import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { setVapidDetails, sendNotification } from 'web-push';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  setVapidDetails(
    'mailto:contact@pantrypop.app',
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );

  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const todayStr = new Date().toISOString().split('T')[0];

  const { data: expiringItems } = await supabaseAdmin
    .from('pantry_items')
    .select('user_id, custom_name')
    .eq('effective_expiry_date', todayStr);

  if (!expiringItems || expiringItems.length === 0) {
    return NextResponse.json({ message: 'Rien à signaler aujourd’hui' });
  }

  const itemsByUser = expiringItems.reduce<Record<string, string[]>>((acc, item) => {
    if (!acc[item.user_id]) acc[item.user_id] = [];
    acc[item.user_id].push(item.custom_name);
    return acc;
  }, {});

  let sentCount = 0;

  for (const [userId, productNames] of Object.entries(itemsByUser)) {
    const { data: subs } = await supabaseAdmin
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (!subs || subs.length === 0) continue;

    const body =
      productNames.length === 1
        ? `À consommer aujourd’hui : ${productNames[0]}`
        : `${productNames.length} produits périment aujourd’hui : ${productNames.slice(0, 2).join(', ')}${productNames.length > 2 ? '...' : ''}`;

    const payload = JSON.stringify({
      title: 'PantryPop — Alerte fraîcheur',
      body,
      url: '/',
    });

    for (const sub of subs) {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sentCount++;
      } catch (err: unknown) {
        if (
          typeof err === 'object' &&
          err !== null &&
          'statusCode' in err &&
          (err as { statusCode: number }).statusCode === 410
        ) {
          await supabaseAdmin.from('push_subscriptions').delete().eq('id', sub.id);
        }
      }
    }
  }

  return NextResponse.json({ success: true, notificationsSent: sentCount });
}