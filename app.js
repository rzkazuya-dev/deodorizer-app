/**
 * メインアプリケーション
 * UI制御とイベントハンドリング
 */

(function () {
    'use strict';

    // グローバル状態
    let currentEditingRoomId = null;
    let currentEditingItemId = null;
    let confirmCallback = null;

    // DOM要素
    const elements = {
        roomsContainer: null,
        emptyState: null,
        addRoomBtn: null,
        roomModal: null,
        itemModal: null,
        confirmModal: null,
        toastContainer: null
    };

    /**
     * アプリケーション初期化
     */
    async function init() {
        console.log('アプリケーション初期化中...');

        // DOM要素を取得
        initializeElements();

        // イベントリスナーを設定
        setupEventListeners();

        // 通知マネージャーを初期化
        if (window.NotificationManager) {
            await window.NotificationManager.initNotificationManager();
        }

        // 部屋リストを描画
        renderRooms();

        console.log('アプリケーション初期化完了');
    }

    /**
     * DOM要素を初期化
     */
    function initializeElements() {
        elements.roomsContainer = document.getElementById('rooms-container');
        elements.emptyState = document.getElementById('empty-state');
        elements.addRoomBtn = document.getElementById('add-room-btn');
        elements.roomModal = document.getElementById('room-modal');
        elements.itemModal = document.getElementById('item-modal');
        elements.confirmModal = document.getElementById('confirm-modal');
        elements.toastContainer = document.getElementById('toast-container');
    }

    /**
     * イベントリスナーを設定
     */
    function setupEventListeners() {
        // 部屋追加ボタン
        elements.addRoomBtn.addEventListener('click', () => openRoomModal());

        // 部屋保存ボタン
        document.getElementById('save-room-btn').addEventListener('click', saveRoom);

        // アイテム保存ボタン
        document.getElementById('save-item-btn').addEventListener('click', saveItem);

        // 確認アクション
        document.getElementById('confirm-action-btn').addEventListener('click', () => {
            if (confirmCallback) {
                confirmCallback();
                closeModal('confirm-modal');
                confirmCallback = null;
            }
        });

        // モーダルクローズボタン
        document.querySelectorAll('[data-modal]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modalId = e.currentTarget.getAttribute('data-modal');
                closeModal(modalId);
            });
        });

        // モーダルオーバーレイクリック
        document.querySelectorAll('.modal-overlay').forEach(overlay => {
            overlay.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) {
                    closeModal(modal.id);
                }
            });
        });

        // 通知トグルボタン
        document.getElementById('notification-toggle').addEventListener('click', async () => {
            if (!window.NotificationManager) {
                showToast('通知機能は利用できません', 'error');
                return;
            }

            const permission = window.NotificationManager.getNotificationPermission();

            if (permission === 'granted') {
                window.NotificationManager.sendTestNotification();
                showToast('テスト通知を送信しました', 'success');
            } else {
                const granted = await window.NotificationManager.requestNotificationPermission();
                if (granted) {
                    showToast('通知が有効になりました', 'success');
                    window.NotificationManager.sendTestNotification();
                } else {
                    showToast('通知が拒否されました', 'error');
                }
            }
        });

        // Enterキーでモーダルを保存
        document.getElementById('room-name-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                saveRoom();
            }
        });

        document.getElementById('item-name-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                document.getElementById('item-expiry-input').focus();
            }
        });
    }

    /**
     * 全ての部屋を描画
     */
    function renderRooms() {
        const rooms = window.DataManager.getAllRooms();

        if (rooms.length === 0) {
            elements.emptyState.classList.remove('hidden');
            elements.roomsContainer.innerHTML = '';
            return;
        }

        elements.emptyState.classList.add('hidden');
        elements.roomsContainer.innerHTML = '';

        rooms.forEach(room => {
            const roomCard = createRoomCard(room);
            elements.roomsContainer.appendChild(roomCard);
        });
    }

    /**
     * 部屋カードを作成
     */
    function createRoomCard(room) {
        const card = document.createElement('div');
        card.className = 'room-card';
        card.dataset.roomId = room.id;

        // ヘッダー
        const header = document.createElement('div');
        header.className = 'room-header';

        const title = document.createElement('h2');
        title.className = 'room-title';
        title.textContent = room.name;
        title.addEventListener('click', () => openRoomModal(room.id));

        const actions = document.createElement('div');
        actions.className = 'room-actions';

        const addBtn = document.createElement('button');
        addBtn.className = 'room-action-btn add';
        addBtn.title = 'アイテムを追加';
        addBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
    `;
        addBtn.addEventListener('click', () => openItemModal(room.id));

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'room-action-btn delete';
        deleteBtn.title = '部屋を削除';
        deleteBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="3 6 5 6 21 6"></polyline>
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </svg>
    `;
        deleteBtn.addEventListener('click', () => confirmDeleteRoom(room.id));

        actions.appendChild(addBtn);
        actions.appendChild(deleteBtn);

        header.appendChild(title);
        header.appendChild(actions);

        // アイテムリスト
        const itemsList = document.createElement('div');
        itemsList.className = 'items-list';

        if (room.items && room.items.length > 0) {
            room.items.forEach(item => {
                const itemCard = createItemCard(room.id, item);
                itemsList.appendChild(itemCard);
            });
        } else {
            const emptyMessage = document.createElement('div');
            emptyMessage.className = 'empty-room';
            emptyMessage.textContent = 'アイテムがありません';
            itemsList.appendChild(emptyMessage);
        }

        card.appendChild(header);
        card.appendChild(itemsList);

        return card;
    }

    /**
     * アイテムカードを作成
     */
    function createItemCard(roomId, item) {
        const status = window.DateCalculator.getItemStatus(item.startDate, item.expiryDays);
        const elapsed = window.DateCalculator.getDaysElapsed(item.startDate);
        const remaining = window.DateCalculator.getDaysRemaining(item.startDate, item.expiryDays);

        const card = document.createElement('div');
        card.className = `item-card ${status}`;
        card.dataset.itemId = item.id;

        // ヘッダー
        const header = document.createElement('div');
        header.className = 'item-header';

        const name = document.createElement('div');
        name.className = 'item-name';
        name.textContent = item.name;

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'item-delete-btn';
        deleteBtn.title = '削除';
        deleteBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    `;
        deleteBtn.addEventListener('click', () => confirmDeleteItem(roomId, item.id));

        header.appendChild(name);
        header.appendChild(deleteBtn);

        // 情報
        const info = document.createElement('div');
        info.className = 'item-info';

        const statusText = document.createElement('div');
        statusText.className = 'item-status';

        let statusIcon = '';
        let statusMessage = '';

        if (status === 'expired') {
            statusIcon = `
        <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      `;
            statusMessage = `期限切れ（${Math.abs(remaining)}日超過）`;
        } else if (status === 'warning') {
            statusIcon = `
        <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
          <line x1="12" y1="9" x2="12" y2="13"></line>
          <line x1="12" y1="17" x2="12.01" y2="17"></line>
        </svg>
      `;
            statusMessage = `残り${remaining}日`;
        } else {
            statusIcon = `
        <svg class="status-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;
            statusMessage = `残り${remaining}日`;
        }

        statusText.innerHTML = statusIcon + statusMessage;

        const progress = document.createElement('div');
        progress.textContent = `${elapsed}日経過 / ${item.expiryDays}日間`;

        const startDate = document.createElement('div');
        startDate.textContent = `開始: ${window.DateCalculator.formatDateForDisplay(item.startDate)}`;

        info.appendChild(statusText);
        info.appendChild(progress);
        info.appendChild(startDate);

        card.appendChild(header);
        card.appendChild(info);

        return card;
    }

    /**
     * 部屋追加/編集モーダルを開く
     */
    function openRoomModal(roomId = null) {
        currentEditingRoomId = roomId;

        const title = document.getElementById('room-modal-title');
        const input = document.getElementById('room-name-input');

        if (roomId) {
            const room = window.DataManager.getRoom(roomId);
            title.textContent = '部屋名を編集';
            input.value = room.name;
        } else {
            title.textContent = '新しい部屋';
            input.value = '';
        }

        openModal('room-modal');

        // フォーカスを当てる
        setTimeout(() => input.focus(), 100);
    }

    /**
     * 部屋を保存
     */
    function saveRoom() {
        const input = document.getElementById('room-name-input');
        const name = input.value.trim();

        if (!name) {
            showToast('部屋名を入力してください', 'error');
            input.focus();
            return;
        }

        if (currentEditingRoomId) {
            // 更新
            window.DataManager.updateRoomName(currentEditingRoomId, name);
            showToast('部屋名を更新しました', 'success');
        } else {
            // 新規作成
            window.DataManager.createRoom(name);
            showToast('部屋を追加しました', 'success');
        }

        closeModal('room-modal');
        renderRooms();
    }

    /**
     * 部屋削除確認
     */
    function confirmDeleteRoom(roomId) {
        const room = window.DataManager.getRoom(roomId);

        confirmCallback = () => {
            window.DataManager.deleteRoom(roomId);
            showToast('部屋を削除しました', 'success');
            renderRooms();
        };

        const message = document.getElementById('confirm-message');
        message.textContent = `「${room.name}」を削除してもよろしいですか？この操作は取り消せません。`;

        openModal('confirm-modal');
    }

    /**
     * アイテム追加/編集モーダルを開く
     */
    function openItemModal(roomId, itemId = null) {
        currentEditingRoomId = roomId;
        currentEditingItemId = itemId;

        const title = document.getElementById('item-modal-title');
        const nameInput = document.getElementById('item-name-input');
        const expiryInput = document.getElementById('item-expiry-input');
        const startDateInput = document.getElementById('item-start-date-input');

        if (itemId) {
            const room = window.DataManager.getRoom(roomId);
            const item = room.items.find(i => i.id === itemId);

            title.textContent = 'アイテムを編集';
            nameInput.value = item.name;
            expiryInput.value = item.expiryDays;
            startDateInput.value = item.startDate;
        } else {
            title.textContent = '新しいアイテム';
            nameInput.value = '';
            expiryInput.value = 30;
            startDateInput.value = window.DateCalculator.getTodayString();
        }

        openModal('item-modal');

        setTimeout(() => nameInput.focus(), 100);
    }

    /**
     * アイテムを保存
     */
    function saveItem() {
        const nameInput = document.getElementById('item-name-input');
        const expiryInput = document.getElementById('item-expiry-input');
        const startDateInput = document.getElementById('item-start-date-input');

        const name = nameInput.value.trim();
        const expiryDays = parseInt(expiryInput.value);
        const startDate = startDateInput.value;

        if (!name) {
            showToast('商品名を入力してください', 'error');
            nameInput.focus();
            return;
        }

        if (!expiryDays || expiryDays < 1) {
            showToast('有効な使用期限を入力してください', 'error');
            expiryInput.focus();
            return;
        }

        if (!startDate) {
            showToast('使用開始日を選択してください', 'error');
            startDateInput.focus();
            return;
        }

        if (currentEditingItemId) {
            // 更新
            window.DataManager.updateItem(currentEditingRoomId, currentEditingItemId, {
                name,
                expiryDays,
                startDate
            });
            showToast('アイテムを更新しました', 'success');
        } else {
            // 新規作成
            const item = window.DataManager.createItem(currentEditingRoomId, name, expiryDays);
            if (startDate !== window.DateCalculator.getTodayString()) {
                // 開始日が今日でない場合は更新
                window.DataManager.updateItem(currentEditingRoomId, item.id, { startDate });
            }
            showToast('アイテムを追加しました', 'success');
        }

        closeModal('item-modal');
        renderRooms();
    }

    /**
     * アイテム削除確認
     */
    function confirmDeleteItem(roomId, itemId) {
        const room = window.DataManager.getRoom(roomId);
        const item = room.items.find(i => i.id === itemId);

        confirmCallback = () => {
            window.DataManager.deleteItem(roomId, itemId);
            showToast('アイテムを削除しました', 'success');
            renderRooms();
        };

        const message = document.getElementById('confirm-message');
        message.textContent = `「${item.name}」を削除してもよろしいですか？`;

        openModal('confirm-modal');
    }

    /**
     * モーダルを開く
     */
    function openModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    /**
     * モーダルを閉じる
     */
    function closeModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.add('hidden');
        document.body.style.overflow = '';

        // リセット
        if (modalId === 'room-modal') {
            currentEditingRoomId = null;
        } else if (modalId === 'item-modal') {
            currentEditingRoomId = null;
            currentEditingItemId = null;
        } else if (modalId === 'confirm-modal') {
            confirmCallback = null;
        }
    }

    /**
     * トースト通知を表示
     */
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;

        elements.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 3000);
    }

    // アプリケーション初期化を実行
    document.addEventListener('DOMContentLoaded', init);

    // グローバルに公開（デバッグ用）
    window.App = {
        renderRooms,
        openRoomModal,
        openItemModal,
        showToast
    };
})();
