const CACHE_NAME = 'deodorizer-v1';
const ASSETS_TO_CACHE = [
    '/',
    '/index.html',
    '/style.css',
    '/app.js',
    '/data-manager.js',
    '/date-calculator.js',
    '/notification-manager.js',
    '/manifest.json',
    '/icons/icon-192x192.png',
    '/icons/icon-512x512.png'
];

// インストール時にキャッシュを作成
self.addEventListener('install', (event) => {
    console.log('Service Worker: インストール中...');

    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: ファイルをキャッシュ中...');
                return cache.addAll(ASSETS_TO_CACHE);
            })
            .then(() => {
                console.log('Service Worker: インストール完了');
                return self.skipWaiting();
            })
    );
});

// アクティベート時に古いキャッシュを削除
self.addEventListener('activate', (event) => {
    console.log('Service Worker: アクティベート中...');

    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames
                        .filter((cacheName) => cacheName !== CACHE_NAME)
                        .map((cacheName) => caches.delete(cacheName))
                );
            })
            .then(() => {
                console.log('Service Worker: アクティベート完了');
                return self.clients.claim();
            })
    );
});

// フェッチ時のキャッシュ戦略（Cache First with Network Fallback）
self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request)
            .then((cachedResponse) => {
                if (cachedResponse) {
                    return cachedResponse;
                }

                return fetch(event.request)
                    .then((networkResponse) => {
                        // 成功したレスポンスをキャッシュに追加
                        if (networkResponse && networkResponse.status === 200) {
                            const responseToCache = networkResponse.clone();
                            caches.open(CACHE_NAME)
                                .then((cache) => {
                                    cache.put(event.request, responseToCache);
                                });
                        }

                        return networkResponse;
                    })
                    .catch(() => {
                        // オフライン時のフォールバック
                        if (event.request.destination === 'document') {
                            return caches.match('/index.html');
                        }
                    });
            })
    );
});

// プッシュ通知受信時の処理
self.addEventListener('push', (event) => {
    console.log('Service Worker: プッシュ通知を受信しました');

    let notificationData = {
        title: '消臭剤管理',
        body: '新しい通知があります',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-192x192.png',
        vibrate: [200, 100, 200],
        tag: 'default',
        requireInteraction: false
    };

    if (event.data) {
        try {
            const data = event.data.json();
            notificationData = { ...notificationData, ...data };
        } catch (e) {
            notificationData.body = event.data.text();
        }
    }

    event.waitUntil(
        self.registration.showNotification(notificationData.title, {
            body: notificationData.body,
            icon: notificationData.icon,
            badge: notificationData.badge,
            vibrate: notificationData.vibrate,
            tag: notificationData.tag,
            requireInteraction: notificationData.requireInteraction,
            data: notificationData.data
        })
    );
});

// 通知クリック時の処理
self.addEventListener('notificationclick', (event) => {
    console.log('Service Worker: 通知がクリックされました');

    event.notification.close();

    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true })
            .then((clientList) => {
                // 既に開いているウィンドウがあればフォーカス
                for (let client of clientList) {
                    if (client.url === '/' && 'focus' in client) {
                        return client.focus();
                    }
                }

                // なければ新しいウィンドウを開く
                if (clients.openWindow) {
                    return clients.openWindow('/');
                }
            })
    );
});

// バックグラウンド同期（将来的な拡張用）
self.addEventListener('sync', (event) => {
    console.log('Service Worker: バックグラウンド同期中...');

    if (event.tag === 'sync-data') {
        event.waitUntil(
            // データ同期処理をここに実装
            Promise.resolve()
        );
    }
});

// 定期的なバックグラウンドタスク（期限チェック）
self.addEventListener('periodicsync', (event) => {
    console.log('Service Worker: 定期同期中...');

    if (event.tag === 'check-expiry') {
        event.waitUntil(
            checkExpiringItems()
        );
    }
});

/**
 * 期限切れ間近のアイテムをチェックして通知
 */
async function checkExpiringItems() {
    // この関数は定期的に実行され、期限切れ間近のアイテムをチェック
    console.log('期限チェックを実行中...');

    // 実際の実装では、IndexedDBからデータを読み取り、
    // 期限切れ間近のアイテムを見つけて通知を送信

    return Promise.resolve();
}
