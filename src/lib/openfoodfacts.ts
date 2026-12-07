import { createClient } from '@/lib/supabase/client';
import { getDefaultOpenedDays } from './shelf-life';

export interface ScannedProduct {
  barcode: string;
  name: string;
  brand: string | null;
  image_url: string | null;
  default_opened_days: number;
}

export async function lookupBarcode(barcode: string): Promise<ScannedProduct | null> {
  const supabase = createClient();

  // 1. Vérifier dans le cache Supabase (maybeSingle évite le 406 si absent)
  const { data: cached } = await supabase
    .from('products_catalog')
    .select('*')
    .eq('barcode', barcode)
    .maybeSingle();

  if (cached) {
    return {
      barcode: cached.barcode,
      name: cached.name,
      brand: cached.brand,
      image_url: cached.image_url,
      default_opened_days: cached.default_opened_days,
    };
  }

  // 2. Sinon, interroger l'API Open Food Facts
  try {
    const res = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${barcode}.json?fields=product_name,product_name_fr,brands,image_front_small_url,categories_tags`
    );
    const json = await res.json();

    if (json.status !== 1 || !json.product) return null;

    const p = json.product;
    const name = p.product_name_fr || p.product_name || 'Produit inconnu';
    const brand = p.brands ? p.brands.split(',')[0].trim() : null;
    const image_url = p.image_front_small_url || null;
    const categoriesTags: string[] = p.categories_tags || [];
    const default_opened_days = getDefaultOpenedDays(categoriesTags);

    // 3. Sauvegarder dans le catalogue partagé
    await supabase.from('products_catalog').upsert({
      barcode,
      name,
      brand,
      image_url,
      category_tag: categoriesTags[0] || null,
      default_opened_days,
    });

    return { barcode, name, brand, image_url, default_opened_days };
  } catch {
    return null;
  }
}