/**
 * economy.js — Stage 3: Coin Economy, Betting Validation & Session Statistics
 *
 * Handles:
 *   - Player coin balance (starting at 1,000)
 *   - Safe bet deduction (once per spin, no negative balances)
 *   - Safe payout crediting (gross payouts tracked separately from wagers)
 *   - Spin error refunding (once per failed spin, no duplicate refunds)
 *   - Bet clamping (minimum 10, capped only by available funds)
 *   - Session & Statistics UI synchronization
 */

'use strict';

const Economy = {
  STARTING_BALANCE: 1000,
  MIN_BET: 10,

  balance: 1000,
  pendingBet: null,

  stats: {
    spins: 0,
    wins: 0,
    losses: 0,
    bestWin: 0,
    totalWagered: 0,
    totalEarned: 0
  },

  /**
   * Initialize economy state and sync UI
   */
  init() {
    this.updateBalanceDisplay();
    this.updateStatsDisplay();
  },

  /**
   * Reset economy to initial state (used by tests)
   */
  reset() {
    this.balance = this.STARTING_BALANCE;
    this.pendingBet = null;
    this.stats = {
      spins: 0,
      wins: 0,
      losses: 0,
      bestWin: 0,
      totalWagered: 0,
      totalEarned: 0
    };
    this.updateBalanceDisplay();
    this.updateStatsDisplay();
  },

  /**
   * Get current coin balance
   */
  getBalance() {
    return this.balance;
  },

  /**
   * Check whether the player can afford a given amount
   */
  canAfford(amount) {
    return typeof amount === 'number' &&
      Number.isFinite(amount) &&
      amount > 0 &&
      this.balance >= amount;
  },

  /**
   * Check if a spin transaction is currently in progress
   */
  hasPendingSpin() {
    return this.pendingBet !== null;
  },

  /**
   * Add coins to the balance (used by Stage 4 progression level-up rewards).
   * Stage 4 rewards are virtual coins only — never negative, no real money.
   */
  addBalance(amount) {
    const n = Number(amount);
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) return 0;
    this.balance += n;
    this.updateBalanceDisplay();
    return n;
  },

  /**
   * Clamp a requested bet to the minimum and the available balance.
   * There is no upper limit other than the player's coins: any positive
   * whole number up to (and including) the full balance is valid.
   * If balance is below MIN_BET, returns MIN_BET (canAfford will be false).
   */
  clampBet(amount) {
    const numeric = Number(amount);
    const wholeBet = Number.isFinite(numeric) ? Math.floor(numeric) : this.MIN_BET;
    if (this.balance < this.MIN_BET) {
      return this.MIN_BET;
    }
    const affordableMax = Math.max(this.MIN_BET, Math.floor(this.balance));
    return Math.max(this.MIN_BET, Math.min(wholeBet, affordableMax));
  },

  /**
   * Deduct bet at spin start.
   * Ensures deduction happens at most once per spin and never goes negative.
   */
  beginSpin(bet) {
    if (this.pendingBet !== null) {
      return false;
    }
    if (typeof bet !== 'number' || !Number.isFinite(bet) || !Number.isInteger(bet) || bet < this.MIN_BET) {
      return false;
    }
    if (!this.canAfford(bet)) {
      return false;
    }

    this.balance -= bet;
    this.pendingBet = bet;
    this.updateBalanceDisplay();
    return true;
  },

  /**
   * Complete a spin: credit gross payout and record statistics once.
   */
  completeSpin(payoutResult) {
    if (this.pendingBet === null) {
      return false;
    }

    const wagered = this.pendingBet;
    this.pendingBet = null;

    const isWin = Boolean(payoutResult && payoutResult.isWin && payoutResult.payout > 0);
    const payout = isWin ? payoutResult.payout : 0;

    if (payout > 0) {
      this.balance += payout;
    }

    this.stats.spins += 1;
    this.stats.totalWagered += wagered;

    if (isWin) {
      this.stats.wins += 1;
      this.stats.totalEarned += payout; // Gross payout, not net profit
      if (payout > this.stats.bestWin) {
        this.stats.bestWin = payout;
      }
    } else {
      this.stats.losses += 1;
    }

    this.updateBalanceDisplay();
    this.updateStatsDisplay();
    return true;
  },

  /**
   * Refund pending bet if a spin fails unexpectedly.
   * Prevents duplicate refunds by clearing pendingBet.
   */
  refundSpin() {
    if (this.pendingBet === null) {
      return false;
    }
    this.balance += this.pendingBet;
    this.pendingBet = null;
    this.updateBalanceDisplay();
    return true;
  },

  /**
   * Update header balance display
   */
  updateBalanceDisplay() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('header-balance');
    if (el) {
      el.textContent = this.balance.toLocaleString();
    }
  },

  /**
   * Update session sidebar and statistics section
   */
  updateStatsDisplay() {
    if (typeof document === 'undefined') return;

    const setEl = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    // Session sidebar
    setEl('sess-spins', this.stats.spins.toLocaleString());
    setEl('sess-wins', this.stats.wins.toLocaleString());
    setEl('sess-best', this.stats.bestWin.toLocaleString());

    // Statistics section
    setEl('stat-spins', this.stats.spins.toLocaleString());
    setEl('stat-wins', this.stats.wins.toLocaleString());
    setEl('stat-losses', this.stats.losses.toLocaleString());
    setEl('stat-biggest', this.stats.bestWin.toLocaleString());
    setEl('stat-earned', this.stats.totalEarned.toLocaleString());
  },

  /**
   * Snapshot of current state for testing/debugging
   */
  getState() {
    return {
      balance: this.balance,
      pendingBet: this.pendingBet,
      stats: { ...this.stats }
    };
  }
};

if (typeof window !== 'undefined') {
  window.Economy = Economy;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Economy };
}
