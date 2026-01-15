/**
 * 通知管理
 * プッシュ通知の登録、スケジューリング、表示
 */

(function () {
    'use strict';

    /**
     * 通知権限をリクエスト
     * @returns {Promise<boolean>} 権限が付与されたらtrue
     */
    async function requestNotificationPermission() {
        if (!('Notification' in window)) {
            console.warn('このブラウザはプッシュ通知に対応していません');
            return false;
        }

        if (Notification.permission === 'granted') {
            return true;
        }

        if (Notification.permission !== 'denied') {
            const permission = await Notification.requestPermission();
            return permission === 'granted';
        }

        return false;
    }

    /**
     * 通知権限の状態を取得
     * @returns {string} 'granted' | 'denied' | 'default'
     */
    function getNotificationPermission() {
        if (!('Notification' in window)) {
            return 'denied';
        }
        return Notification.permission;
    }

    /**
     * 通知を表示
     * @param {string} title - 通知タイトル
     * @param {Object} options - 通知オプション
     */
    function showNotification(title, options = {}) {
        if (getNotificationPermission() !== 'granted') {
            console.warn('通知権限が付与されていません');
            return;
        }

        const defaultOptions = {
            icon: '/icons/icon-192x192.png',
            badge: '/icons/icon-192x192.png',
            vibrate: [200, 100, 200],
            tag: 'deodorizer-notification',
            requireInteraction: false,
            ...options
        };

        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
            // Service Workerから通知を表示
            navigator.serviceWorker.ready.then(registration => {
                registration.showNotification(title, defaultOptions);
            });
        } else {
            // 直接通知を表示
            new Notification(title, defaultOptions);
        }
    }

    /**
     * テスト通知を送信
     */
    function sendTestNotification() {
        showNotification('テスト通知', {
            body: '通知が正しく設定されています！',
            icon: '/icons/icon-192x192.png'
        });
    }

    /**
     * 期限切れアラート通知を送信
     * @param {string} roomName - 部屋名
     * @param {string} itemName - アイテム名
     * @param {number} daysRemaining - 残り日数
     */
    function sendExpiryAlert(roomName, itemName, daysRemaining) {
        let body = '';
        let urgency = 'normal';

        if (daysRemaining <= 0) {
            body = `【${roomName}】の「${itemName}」は使用期限が切れています！`;
            urgency = 'high';
        } else if (daysRemaining <= 3) {
            body = `【${roomName}】の「${itemName}」はあと${daysRemaining}日で使用期限が切れます`;
            urgency = 'high';
        }

        showNotification('消臭剤の使用期限アラート', {
            body: body,
            icon: '/icons/icon-192x192.png',
            badge: '/icons/icon-192x192.png',
            tag: `expiry-${roomName}-${itemName}`,
            urgency: urgency,
            data: {
                type: 'expiry-alert',
                roomName: roomName,
                itemName: itemName,
                daysRemaining: daysRemaining
            }
        });
    }

    /**
     * 毎日のチェックを実行し、期限切れ間近のアイテムに通知を送る
     */
    function checkAndNotifyExpiring() {
        const rooms = window.DataManager.getAllRooms();

        rooms.forEach(room => {
            room.items.forEach(item => {
                const remaining = window.DateCalculator.getDaysRemaining(item.startDate, item.expiryDays);

                // 3日前、2日前、1日前、当日、期限切れ後に通知
                if (remaining === 3 || remaining === 2 || remaining === 1 || remaining === 0 || remaining < 0) {
                    sendExpiryAlert(room.name, item.name, remaining);
                }
            });
        });
    }

    /**
     * 定期的な通知チェックをスケジュール
     * 毎日午前9時にチェックを実行
     */
    function scheduleNotificationCheck() {
        // 次の午前9時までの時間を計算
        const now = new Date();
        const nextCheck = new Date();
        nextCheck.setHours(9, 0, 0, 0);

        if (now.getHours() >= 9) {
            // 今日の9時を過ぎていたら明日の9時に設定
            nextCheck.setDate(nextCheck.getDate() + 1);
        }

        const timeUntilCheck = nextCheck.getTime() - now.getTime();

        setTimeout(() => {
            checkAndNotifyExpiring();
            // 24時間ごとに繰り返し
            setInterval(checkAndNotifyExpiring, 24 * 60 * 60 * 1000);
        }, timeUntilCheck);

        console.log(`次の通知チェック: ${nextCheck.toLocaleString('ja-JP')}`);
    }

    /**
     * 通知マネージャーの初期化
     */
    async function initNotificationManager() {
        // 権限をリクエスト
        const granted = await requestNotificationPermission();

        if (granted) {
            console.log('通知権限が付与されました');

            // 即座にチェックを実行（アプリ起動時）
            checkAndNotifyExpiring();

            // 定期チェックをスケジュール
            scheduleNotificationCheck();
        } else {
            console.warn('通知権限が拒否されました');
        }

        return granted;
    }

    // グローバルオブジェクトにエクスポート
    window.NotificationManager = {
        requestNotificationPermission,
        getNotificationPermission,
        showNotification,
        sendTestNotification,
        sendExpiryAlert,
        checkAndNotifyExpiring,
        scheduleNotificationCheck,
        initNotificationManager
    };
})();
