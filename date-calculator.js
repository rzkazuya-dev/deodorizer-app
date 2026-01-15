/**
 * 日付計算ユーティリティ
 * 使用開始日からの経過日数や残り日数を計算
 */

(function () {
    'use strict';

    /**
     * 2つの日付間の日数差を計算
     * @param {Date} date1 - 開始日
     * @param {Date} date2 - 終了日
     * @returns {number} 日数差
     */
    function daysBetween(date1, date2) {
        const oneDay = 24 * 60 * 60 * 1000; // ミリ秒単位の1日
        const diffTime = date2.getTime() - date1.getTime();
        return Math.floor(diffTime / oneDay);
    }

    /**
     * 使用開始日からの経過日数を計算
     * @param {string|Date} startDate - 使用開始日
     * @returns {number} 経過日数
     */
    function getDaysElapsed(startDate) {
        const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
        const today = new Date();
        today.setHours(0, 0, 0, 0); // 今日の00:00:00に設定

        return daysBetween(start, today);
    }

    /**
     * 残り日数を計算
     * @param {string|Date} startDate - 使用開始日
     * @param {number} expiryDays - 使用期限（日数）
     * @returns {number} 残り日数（負の値は期限切れ）
     */
    function getDaysRemaining(startDate, expiryDays) {
        const elapsed = getDaysElapsed(startDate);
        return expiryDays - elapsed;
    }

    /**
     * 期限切れかどうかを判定
     * @param {string|Date} startDate - 使用開始日
     * @param {number} expiryDays - 使用期限（日数）
     * @returns {boolean} 期限切れならtrue
     */
    function isExpired(startDate, expiryDays) {
        return getDaysRemaining(startDate, expiryDays) < 0;
    }

    /**
     * アイテムのステータスを判定
     * @param {string|Date} startDate - 使用開始日
     * @param {number} expiryDays - 使用期限（日数）
     * @returns {string} 'expired' | 'warning' | 'normal'
     */
    function getItemStatus(startDate, expiryDays) {
        const remaining = getDaysRemaining(startDate, expiryDays);

        if (remaining < 0) {
            return 'expired';
        } else if (remaining <= 3) {
            return 'warning';
        } else {
            return 'normal';
        }
    }

    /**
     * 日付を YYYY-MM-DD 形式にフォーマット
     * @param {Date} date - フォーマットする日付
     * @returns {string} フォーマットされた日付文字列
     */
    function formatDate(date) {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    /**
     * 今日の日付を YYYY-MM-DD 形式で取得
     * @returns {string} 今日の日付
     */
    function getTodayString() {
        return formatDate(new Date());
    }

    /**
     * 日付文字列を読みやすい形式に変換
     * @param {string} dateString - YYYY-MM-DD 形式の日付
     * @returns {string} 表示用の日付文字列（例: 2026年1月15日）
     */
    function formatDateForDisplay(dateString) {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        return `${year}年${month}月${day}日`;
    }

    // グローバルオブジェクトにエクスポート
    window.DateCalculator = {
        daysBetween,
        getDaysElapsed,
        getDaysRemaining,
        isExpired,
        getItemStatus,
        formatDate,
        getTodayString,
        formatDateForDisplay
    };
})();
