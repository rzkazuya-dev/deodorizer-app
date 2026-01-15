/**
 * データ管理レイヤー
 * LocalStorageを使用したデータの永続化とCRUD操作
 */

(function () {
    'use strict';

    const STORAGE_KEY = 'deodorizer_rooms';

    /**
     * UUIDを生成
     * @returns {string} UUID
     */
    function generateId() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }

    /**
     * LocalStorageから全データを読み込み
     * @returns {Array} 部屋のリスト
     */
    function loadData() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (error) {
            console.error('データの読み込みに失敗しました:', error);
            return [];
        }
    }

    /**
     * LocalStorageに全データを保存
     * @param {Array} rooms - 部屋のリスト
     */
    function saveData(rooms) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
            return true;
        } catch (error) {
            console.error('データの保存に失敗しました:', error);
            return false;
        }
    }

    /**
     * 新しい部屋を作成
     * @param {string} name - 部屋名
     * @returns {Object} 作成された部屋
     */
    function createRoom(name) {
        const rooms = loadData();

        const newRoom = {
            id: generateId(),
            name: name || '新しい部屋',
            createdAt: new Date().toISOString(),
            items: []
        };

        rooms.push(newRoom);
        saveData(rooms);

        return newRoom;
    }

    /**
     * 部屋を削除
     * @param {string} roomId - 部屋ID
     * @returns {boolean} 成功したらtrue
     */
    function deleteRoom(roomId) {
        const rooms = loadData();
        const filteredRooms = rooms.filter(room => room.id !== roomId);

        if (filteredRooms.length === rooms.length) {
            return false; // 削除対象が見つからなかった
        }

        return saveData(filteredRooms);
    }

    /**
     * 部屋名を更新
     * @param {string} roomId - 部屋ID
     * @param {string} newName - 新しい部屋名
     * @returns {boolean} 成功したらtrue
     */
    function updateRoomName(roomId, newName) {
        const rooms = loadData();
        const room = rooms.find(r => r.id === roomId);

        if (!room) {
            return false;
        }

        room.name = newName;
        return saveData(rooms);
    }

    /**
     * 特定の部屋を取得
     * @param {string} roomId - 部屋ID
     * @returns {Object|null} 部屋オブジェクト
     */
    function getRoom(roomId) {
        const rooms = loadData();
        return rooms.find(room => room.id === roomId) || null;
    }

    /**
     * 新しいアイテムを部屋に追加
     * @param {string} roomId - 部屋ID
     * @param {string} name - 商品名
     * @param {number} expiryDays - 使用期限（日数）
     * @returns {Object|null} 作成されたアイテム
     */
    function createItem(roomId, name, expiryDays) {
        const rooms = loadData();
        const room = rooms.find(r => r.id === roomId);

        if (!room) {
            return null;
        }

        const newItem = {
            id: generateId(),
            name: name || '新しいアイテム',
            startDate: window.DateCalculator.getTodayString(),
            expiryDays: parseInt(expiryDays) || 30,
            createdAt: new Date().toISOString()
        };

        room.items.push(newItem);
        saveData(rooms);

        return newItem;
    }

    /**
     * アイテムを削除
     * @param {string} roomId - 部屋ID
     * @param {string} itemId - アイテムID
     * @returns {boolean} 成功したらtrue
     */
    function deleteItem(roomId, itemId) {
        const rooms = loadData();
        const room = rooms.find(r => r.id === roomId);

        if (!room) {
            return false;
        }

        const initialLength = room.items.length;
        room.items = room.items.filter(item => item.id !== itemId);

        if (room.items.length === initialLength) {
            return false; // 削除対象が見つからなかった
        }

        return saveData(rooms);
    }

    /**
     * アイテムを更新
     * @param {string} roomId - 部屋ID
     * @param {string} itemId - アイテムID
     * @param {Object} updates - 更新内容 { name?, expiryDays?, startDate? }
     * @returns {boolean} 成功したらtrue
     */
    function updateItem(roomId, itemId, updates) {
        const rooms = loadData();
        const room = rooms.find(r => r.id === roomId);

        if (!room) {
            return false;
        }

        const item = room.items.find(i => i.id === itemId);

        if (!item) {
            return false;
        }

        if (updates.name !== undefined) {
            item.name = updates.name;
        }
        if (updates.expiryDays !== undefined) {
            item.expiryDays = parseInt(updates.expiryDays);
        }
        if (updates.startDate !== undefined) {
            item.startDate = updates.startDate;
        }

        return saveData(rooms);
    }

    /**
     * 全ての部屋を取得
     * @returns {Array} 部屋のリスト
     */
    function getAllRooms() {
        return loadData();
    }

    /**
     * 期限が切れる予定のアイテムを取得（通知用）
     * @param {number} daysBeforeExpiry - 何日前のアイテムを取得するか
     * @returns {Array} { room, item }の配列
     */
    function getItemsExpiringIn(daysBeforeExpiry) {
        const rooms = loadData();
        const expiringItems = [];

        rooms.forEach(room => {
            room.items.forEach(item => {
                const remaining = window.DateCalculator.getDaysRemaining(item.startDate, item.expiryDays);

                if (remaining === daysBeforeExpiry) {
                    expiringItems.push({
                        room: room,
                        item: item
                    });
                }
            });
        });

        return expiringItems;
    }

    /**
     * 全データをクリア（デバッグ用）
     */
    function clearAllData() {
        localStorage.removeItem(STORAGE_KEY);
    }

    // グローバルオブジェクトにエクスポート
    window.DataManager = {
        loadData,
        saveData,
        createRoom,
        deleteRoom,
        updateRoomName,
        getRoom,
        createItem,
        deleteItem,
        updateItem,
        getAllRooms,
        getItemsExpiringIn,
        clearAllData
    };
})();
