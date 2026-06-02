"use client";

import { useState, useRef } from "react";
import {
  Plus,
  ArrowLeftRight,
  BarChart3,
  Settings,
  ChevronRight,
  CreditCard,
  TrendingUp,
  Send,
  Download,
  MoreHorizontal,
  Home,
  Repeat,
  X,
  AlertCircle,
} from "lucide-react";

// Исправленные пути к вашим UI-компонентам
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Account {
  id: string;
  name: string;
  balance: number;
  currency: string;
  color: string;
}

interface Transaction {
  id: number;
  category: string;
  amount: number;
  isIncome: boolean;
  timestamp: Date;
  accountId: string;
  type: "income" | "expense" | "transfer";
  toAccountId?: string;
}

// ─── Default Accounts ─────────────────────────────────────────────────────────

const DEFAULT_ACCOUNTS: Account[] = [
  { id: "main", name: "Основной счёт", balance: 125000, currency: "₽", color: "from-violet-600 to-blue-500" },
  { id: "savings", name: "Накопления", balance: 450000, currency: "₽", color: "from-emerald-600 to-teal-500" },
  { id: "invest", name: "Инвестиции", balance: 89500, currency: "₽", color: "from-amber-500 to-orange-500" },
];

const EXTERNAL_BANKS = [
  { id: "sber", name: "Сбербанк", color: "bg-emerald-500" },
  { id: "tbank", name: "Т-Банк", color: "bg-yellow-400" },
  { id: "alfa", name: "Альфа-Банк", color: "bg-rose-600" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString("ru-RU", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function timeStr(d: Date) {
  return d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function dateStr(d: Date) {
  return d.toLocaleDateString("ru-RU", { day: "numeric", month: "short" });
}

const CATEGORY_COLORS: Record<string, string> = {
  "Зарплата": "bg-emerald-500",
  "Фриланс": "bg-blue-500",
  "Инвестиции": "bg-amber-500",
  "Подарок": "bg-pink-500",
  "Еда": "bg-orange-500",
  "Транспорт": "bg-cyan-500",
  "ЖКХ": "bg-slate-500",
  "Развлечения": "bg-purple-500",
  "Покупки": "bg-rose-500",
  "Перевод": "bg-violet-500",
};

function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] || "bg-gray-500";
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Page() {
  const [activeTab, setActiveTab] = useState<"home" | "transfers">("home");
  const [accounts, setAccounts] = useState<Account[]>(DEFAULT_ACCOUNTS);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("main");

  // Add account modal
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAccountName, setNewAccountName] = useState("");
  const [newAccountBalance, setNewAccountBalance] = useState("");

  // Add transaction modal
  const [showAddTx, setShowAddTx] = useState(false);
  const [txCategory, setTxCategory] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txIsIncome, setTxIsIncome] = useState(true);
  const [txAccountId, setTxAccountId] = useState("main");

  // Transfer state
  const [transferType, setTransferType] = useState<"internal" | "external">("internal");
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [externalBank, setExternalBank] = useState("");
  const [recipientInfo, setRecipientInfo] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferError, setTransferError] = useState("");

  const nextTxId = useRef(1);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId) || accounts[0];
  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  function handleAddAccount() {
    const name = newAccountName.trim();
    if (!name) return;
    const balance = parseFloat(newAccountBalance.replace(",", ".")) || 0;
    const colors = [
      "from-violet-600 to-blue-500",
      "from-emerald-600 to-teal-500",
      "from-amber-500 to-orange-500",
      "from-pink-500 to-rose-500",
      "from-cyan-500 to-blue-500",
    ];
    const newAccount: Account = {
      id: `acc-${Date.now()}`,
      name,
      balance,
      currency: "₽",
      color: colors[accounts.length % colors.length],
    };
    setAccounts((prev) => [...prev, newAccount]);
    setNewAccountName("");
    setNewAccountBalance("");
    setShowAddAccount(false);
  }

  function handleAddTransaction() {
    const category = txCategory.trim();
    if (!category) return;
    const amount = parseFloat(txAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) return;

    const tx: Transaction = {
      id: nextTxId.current++,
      category,
      amount,
      isIncome: txIsIncome,
      timestamp: new Date(),
      accountId: txAccountId,
      type: txIsIncome ? "income" : "expense",
    };
    setTransactions((prev) => [tx, ...prev]);
    setAccounts((prev) =>
        prev.map((a) =>
            a.id === txAccountId
                ? { ...a, balance: txIsIncome ? a.balance + amount : a.balance - amount }
                : a
        )
    );
    setTxCategory("");
    setTxAmount("");
    setShowAddTx(false);
  }

  function handleTransfer() {
    setTransferError("");

    if (!transferFrom) {
      setTransferError("Выберите счёт списания");
      return;
    }

    const amount = parseFloat(transferAmount.replace(",", "."));
    if (isNaN(amount) || amount <= 0) {
      setTransferError("Введите корректную сумму");
      return;
    }

    const fromAccount = accounts.find((a) => a.id === transferFrom);
    if (!fromAccount || fromAccount.balance < amount) {
      setTransferError("Недостаточно средств");
      return;
    }

    if (transferType === "internal") {
      if (!transferTo || transferFrom === transferTo) {
        setTransferError("Выберите другой счёт зачисления");
        return;
      }

      const tx: Transaction = {
        id: nextTxId.current++,
        category: "Перевод",
        amount,
        isIncome: false,
        timestamp: new Date(),
        accountId: transferFrom,
        type: "transfer",
        toAccountId: transferTo,
      };

      setTransactions((prev) => [tx, ...prev]);
      setAccounts((prev) =>
          prev.map((a) => {
            if (a.id === transferFrom) return { ...a, balance: a.balance - amount };
            if (a.id === transferTo) return { ...a, balance: a.balance + amount };
            return a;
          })
      );
      setTransferTo("");
    } else {
      if (!externalBank) {
        setTransferError("Выберите банк-получатель");
        return;
      }
      if (!recipientInfo.trim()) {
        setTransferError("Введите номер телефона или карты");
        return;
      }

      const selectedBankObj = EXTERNAL_BANKS.find(b => b.id === externalBank);
      const bankName = selectedBankObj ? selectedBankObj.name : "Другой банк";

      const tx: Transaction = {
        id: nextTxId.current++,
        category: `В ${bankName}`,
        amount,
        isIncome: false,
        timestamp: new Date(),
        accountId: transferFrom,
        type: "expense",
      };

      setTransactions((prev) => [tx, ...prev]);
      setAccounts((prev) =>
          prev.map((a) => (a.id === transferFrom ? { ...a, balance: a.balance - amount } : a))
      );
      setExternalBank("");
      setRecipientInfo("");
    }

    setTransferAmount("");
  }

  const accountTransactions = transactions.filter(
      (t) => t.accountId === selectedAccountId || t.toAccountId === selectedAccountId
  );

  return (
      <div className="min-h-screen bg-background text-foreground font-sans flex flex-col">
        {/* ─── Hero Section ─── */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.45_0.28_285)] via-[oklch(0.50_0.25_270)] to-[oklch(0.55_0.22_250)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.15),transparent_50%)]" />

          <div className="relative px-5 pt-12 pb-8">
            <div className="flex items-center justify-between mb-8">
              <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-white font-semibold">
                {selectedAccount.name.charAt(0)}
              </div>
              <div className="flex-1 mx-4">
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur rounded-full px-4 py-2.5">
                  <svg className="w-4 h-4 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span className="text-white/60 text-sm">Поиск</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button className="w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-white" />
                </button>
                <button className="w-10 h-10 rounded-full bg-white/10 backdrop-blur flex items-center justify-center">
                  <Settings className="w-5 h-5 text-white" />
                </button>
              </div>
            </div>

            <div className="text-center mb-6">
              <p className="text-white/70 text-sm mb-1">{selectedAccount.name}</p>
              <h1 className="text-5xl font-bold text-white tracking-tight">
                {fmt(selectedAccount.balance)}
                <span className="text-3xl ml-1">{selectedAccount.currency}</span>
              </h1>
              <button
                  onClick={() => {
                    const idx = accounts.findIndex((a) => a.id === selectedAccountId);
                    const nextIdx = (idx + 1) % accounts.length;
                    setSelectedAccountId(accounts[nextIdx].id);
                  }}
                  className="mt-3 inline-flex items-center gap-1 bg-white/20 backdrop-blur text-white text-sm font-medium px-4 py-1.5 rounded-full"
              >
                Счета
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-center gap-6 mt-6">
              {[
                { icon: Plus, label: "Добавить", action: () => setShowAddTx(true) },
                { icon: ArrowLeftRight, label: "Перевод", action: () => setActiveTab("transfers") },
                { icon: CreditCard, label: "Детали", action: () => {} },
                { icon: MoreHorizontal, label: "Ещё", action: () => {} },
              ].map((item) => (
                  <button key={item.label} onClick={item.action} className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 rounded-full bg-white/15 backdrop-blur flex items-center justify-center hover:bg-white/25 transition-colors">
                      <item.icon className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-white/80 text-xs">{item.label}</span>
                  </button>
              ))}
            </div>
          </div>
        </div>

        {/* ─── Content Area ─── */}
        <div className="flex-1 bg-background rounded-t-3xl -mt-4 relative z-10">
          {activeTab === "home" && (
              <div className="px-5 py-6">
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-foreground">Мои счета</h2>
                    <button
                        onClick={() => setShowAddAccount(true)}
                        className="text-sm text-[oklch(0.65_0.24_265)] font-medium flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Добавить
                    </button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 scrollbar-hide">
                    {accounts.map((account) => (
                        <button
                            key={account.id}
                            onClick={() => setSelectedAccountId(account.id)}
                            className={`flex-shrink-0 w-40 p-4 rounded-2xl bg-gradient-to-br ${account.color} relative overflow-hidden transition-transform ${
                                selectedAccountId === account.id ? "ring-2 ring-white/50 scale-105" : ""
                            }`}
                        >
                          <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
                          <p className="text-white/80 text-xs mb-1 truncate">{account.name}</p>
                          <p className="text-white font-bold text-lg">
                            {fmt(account.balance)} {account.currency}
                          </p>
                        </button>
                    ))}
                  </div>
                </div>

                <div className="bg-card rounded-2xl p-4 mb-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm">Общий баланс</p>
                      <p className="text-2xl font-bold text-foreground">{fmt(totalBalance)} ₽</p>
                    </div>
                    <div className="flex items-center gap-1 text-[oklch(0.72_0.19_155)]">
                      <TrendingUp className="w-4 h-4" />
                      <span className="text-sm font-medium">+2.4%</span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold text-foreground">Операции</h2>
                    <button className="text-sm text-[oklch(0.65_0.24_265)] font-medium">
                      Все
                    </button>
                  </div>

                  {accountTransactions.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 rounded-full bg-card mx-auto mb-4 flex items-center justify-center">
                          <CreditCard className="w-8 h-8 text-muted-foreground" />
                        </div>
                        <p className="text-muted-foreground">Нет операций</p>
                        <button
                            onClick={() => setShowAddTx(true)}
                            className="mt-4 text-[oklch(0.65_0.24_265)] font-medium text-sm"
                        >
                          Добавить первую
                        </button>
                      </div>
                  ) : (
                      <div className="space-y-2">
                        {accountTransactions.slice(0, 10).map((tx) => {
                          const isIncoming = tx.type === "transfer" && tx.toAccountId === selectedAccountId;
                          const displayAmount = tx.type === "transfer" && isIncoming ? tx.amount : tx.isIncome ? tx.amount : -tx.amount;
                          const showPositive = displayAmount > 0 || (tx.type === "transfer" && isIncoming);

                          return (
                              <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl bg-card">
                                <div className={`w-10 h-10 rounded-full ${getCategoryColor(tx.category)} flex items-center justify-center`}>
                                  {tx.type === "transfer" ? (
                                      <ArrowLeftRight className="w-5 h-5 text-white" />
                                  ) : tx.isIncome ? (
                                      <Download className="w-5 h-5 text-white" />
                                  ) : (
                                      <Send className="w-5 h-5 text-white" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-foreground font-medium truncate">
                                    {tx.type === "transfer"
                                        ? isIncoming
                                            ? `От: ${accounts.find((a) => a.id === tx.accountId)?.name}`
                                            : `На: ${accounts.find((a) => a.id === tx.toAccountId)?.name}`
                                        : tx.category}
                                  </p>
                                  <p className="text-muted-foreground text-sm">
                                    {dateStr(tx.timestamp)}, {timeStr(tx.timestamp)}
                                  </p>
                                </div>
                                <p
                                    className={`font-semibold ${
                                        showPositive ? "text-[oklch(0.72_0.19_155)]" : "text-foreground"
                                    }`}
                                >
                                  {showPositive ? "+" : "−"}{fmt(Math.abs(displayAmount))} ₽
                                </p>
                              </div>
                          );
                        })}
                      </div>
                  )}
                </div>
              </div>
          )}

          {activeTab === "transfers" && (
              <div className="px-5 py-6">
                <h2 className="text-2xl font-bold text-foreground mb-6">Переводы</h2>

                <div className="flex bg-secondary p-1 rounded-xl mb-6">
                  <button
                      onClick={() => { setTransferType("internal"); setTransferError(""); }}
                      className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                          transferType === "internal" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                      }`}
                  >
                    Между своими
                  </button>
                  <button
                      onClick={() => { setTransferType("external"); setTransferError(""); }}
                      className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                          transferType === "external" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
                      }`}
                  >
                    В другой банк
                  </button>
                </div>

                <div className="bg-card rounded-2xl p-5">
                  <div className="space-y-4">

                    {/* Откуда */}
                    <div>
                      <label className="text-sm text-muted-foreground block mb-2">Откуда</label>
                      <Select value={transferFrom} onValueChange={setTransferFrom}>
                        <SelectTrigger className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground text-left focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none justify-between">
                          <SelectValue placeholder="Выберите счёт" />
                        </SelectTrigger>
                        <SelectContent className="bg-popover border-border text-popover-foreground">
                          {accounts.map((a) => (
                              <SelectItem key={a.id} value={a.id}>
                                <div className="flex items-center gap-2">
                                  <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${a.color}`} />
                                  <span className="font-medium text-foreground">{a.name}</span>
                                  <span className="text-muted-foreground text-xs">({fmt(a.balance)} {a.currency})</span>
                                </div>
                              </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-center my-1">
                      <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                        <ArrowLeftRight className="w-5 h-5 text-muted-foreground" />
                      </div>
                    </div>

                    {/* Куда (Внутренний) */}
                    {transferType === "internal" && (
                        <div>
                          <label className="text-sm text-muted-foreground block mb-2">Куда</label>
                          <Select value={transferTo} onValueChange={setTransferTo}>
                            <SelectTrigger className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground text-left focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none justify-between">
                              <SelectValue placeholder="Выберите счёт зачисления" />
                            </SelectTrigger>
                            <SelectContent className="bg-popover border-border text-popover-foreground">
                              {accounts
                                  .filter((a) => a.id !== transferFrom)
                                  .map((a) => (
                                      <SelectItem key={a.id} value={a.id}>
                                        <div className="flex items-center gap-2">
                                          <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${a.color}`} />
                                          <span className="font-medium text-foreground">{a.name}</span>
                                          <span className="text-muted-foreground text-xs">({fmt(a.balance)} {a.currency})</span>
                                        </div>
                                      </SelectItem>
                                  ))}
                            </SelectContent>
                          </Select>
                        </div>
                    )}

                    {/* В другой банк (Внешний) */}
                    {transferType === "external" && (
                        <>
                          <div>
                            <label className="text-sm text-muted-foreground block mb-2">Банк-получатель</label>
                            <Select value={externalBank} onValueChange={setExternalBank}>
                              <SelectTrigger className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground text-left focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none justify-between">
                                <SelectValue placeholder="Выберите банк" />
                              </SelectTrigger>
                              <SelectContent className="bg-popover border-border text-popover-foreground">
                                {EXTERNAL_BANKS.map((bank) => (
                                    <SelectItem key={bank.id} value={bank.id}>
                                      <div className="flex items-center gap-2.5">
                                        <div className={`w-2 h-2 rounded-full ${bank.color}`} />
                                        <span className="font-medium text-foreground">{bank.name}</span>
                                      </div>
                                    </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <label className="text-sm text-muted-foreground block mb-2">Номер телефона или карты</label>
                            <Input
                                type="text"
                                value={recipientInfo}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRecipientInfo(e.target.value)}
                                placeholder="+7 (999) 000-00-00 или 0000..."
                                className="w-full bg-input border-0 rounded-xl h-14 px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                            />
                          </div>
                        </>
                    )}

                    {/* Сумма */}
                    <div>
                      <label className="text-sm text-muted-foreground block mb-2">Сумма перевода</label>
                      <div className="relative">
                        <Input
                            type="text"
                            inputMode="decimal"
                            value={transferAmount}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTransferAmount(e.target.value)}
                            placeholder="0"
                            className="w-full bg-input border-0 rounded-xl h-14 pl-4 pr-12 text-2xl font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground text-xl">₽</span>
                      </div>
                    </div>

                    {transferError && (
                        <p className="text-[oklch(0.65_0.18_25)] text-sm flex items-center gap-2 px-1">
                          <AlertCircle className="w-4 h-4 shrink-0" />
                          {transferError}
                        </p>
                    )}

                    <Button
                        onClick={handleTransfer}
                        className="w-full bg-[oklch(0.65_0.24_265)] text-white font-semibold h-14 rounded-xl hover:opacity-90 transition-all text-base mt-2"
                    >
                      Перевести
                    </Button>
                  </div>
                </div>

                {/* История */}
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-foreground mb-4">История переводов</h3>
                  {transactions.filter((t) => t.type === "transfer" || t.category.startsWith("В ")).length === 0 ? (
                      <p className="text-center text-muted-foreground py-8 text-sm">Переводов пока нет</p>
                  ) : (
                      <div className="space-y-2">
                        {transactions
                            .filter((t) => t.type === "transfer" || t.category.startsWith("В "))
                            .slice(0, 10)
                            .map((tx) => {
                              const fromAcc = accounts.find((a) => a.id === tx.accountId);
                              const toAcc = accounts.find((a) => a.id === tx.toAccountId);
                              const isExternal = tx.type === "expense";

                              return (
                                  <div key={tx.id} className="flex items-center gap-3 p-3 rounded-xl bg-card">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isExternal ? "bg-amber-500/20 text-amber-400" : "bg-violet-500 text-white"}`}>
                                      <ArrowLeftRight className="w-5 h-5" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <p className="text-foreground font-medium truncate">
                                        {isExternal ? `${fromAcc?.name} → ${tx.category}` : `${fromAcc?.name} → ${toAcc?.name}`}
                                      </p>
                                      <p className="text-muted-foreground text-sm">
                                        {dateStr(tx.timestamp)}, {timeStr(tx.timestamp)}
                                      </p>
                                    </div>
                                    <p className="font-semibold text-foreground">−{fmt(tx.amount)} ₽</p>
                                  </div>
                              );
                            })}
                      </div>
                  )}
                </div>
              </div>
          )}
        </div>

        {/* ─── Bottom Navigation ─── */}
        <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border px-6 py-2 safe-area-pb z-40">
          <div className="flex justify-around items-center max-w-md mx-auto">
            {[
              { id: "home", icon: Home, label: "Главная" },
              { id: "transfers", icon: Repeat, label: "Переводы" },
            ].map((tab) => (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    className={`flex flex-col items-center gap-1 py-2 px-8 rounded-xl transition-colors ${
                        activeTab === tab.id ? "text-[oklch(0.65_0.24_265)]" : "text-muted-foreground"
                    }`}
                >
                  <tab.icon className="w-6 h-6" />
                  <span className="text-xs font-medium">{tab.label}</span>
                </button>
            ))}
          </div>
        </nav>

        {/* ─── Add Account Modal ─── */}
        {showAddAccount && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end">
              <div className="w-full bg-card rounded-t-3xl p-6 animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-foreground">Новый счёт</h3>
                  <button onClick={() => setShowAddAccount(false)} className="text-muted-foreground">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm text-muted-foreground block mb-2">Название</label>
                    <Input
                        value={newAccountName}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewAccountName(e.target.value)}
                        placeholder="Например: Кредитка"
                        className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-muted-foreground block mb-2">Начальный баланс</label>
                    <Input
                        value={newAccountBalance}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewAccountBalance(e.target.value)}
                        placeholder="0"
                        inputMode="decimal"
                        className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                    />
                  </div>
                  <Button
                      onClick={handleAddAccount}
                      className="w-full bg-[oklch(0.65_0.24_265)] text-white font-semibold h-14 rounded-xl hover:opacity-90 transition-all text-base"
                  >
                    Создать счёт
                  </Button>
                </div>
              </div>
            </div>
        )}

        {/* ─── Add Transaction Modal ─── */}
        {showAddTx && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end">
              <div className="w-full bg-card rounded-t-3xl p-6 animate-in slide-in-from-bottom duration-300">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-foreground">Новая операция</h3>
                  <button onClick={() => setShowAddTx(false)} className="text-muted-foreground">
                    <X className="w-6 h-6" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <button
                        onClick={() => setTxIsIncome(true)}
                        className={`flex-1 py-3 rounded-xl font-medium transition-colors ${
                            txIsIncome
                                ? "bg-[oklch(0.72_0.19_155)] text-white"
                                : "bg-secondary text-muted-foreground"
                        }`}
                    >
                      Доход
                    </button>
                    <button
                        onClick={() => setTxIsIncome(false)}
                        className={`flex-1 py-3 rounded-xl font-medium transition-colors ${
                            !txIsIncome
                                ? "bg-[oklch(0.65_0.18_25)] text-white"
                                : "bg-secondary text-muted-foreground"
                        }`}
                    >
                      Расход
                    </button>
                  </div>

                  <div>
                    <label className="text-sm text-muted-foreground block mb-2">Счёт</label>
                    <Select value={txAccountId} onValueChange={setTxAccountId}>
                      <SelectTrigger className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground text-left focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none justify-between">
                        <SelectValue placeholder="Выберите счёт" />
                      </SelectTrigger>
                      <SelectContent className="bg-popover border-border text-popover-foreground">
                        {accounts.map((a) => (
                            <SelectItem key={a.id} value={a.id}>
                              <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full bg-gradient-to-br ${a.color}`} />
                                <span className="font-medium text-foreground">{a.name}</span>
                              </div>
                            </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm text-muted-foreground block mb-2">Категория</label>
                    <Input
                        value={txCategory}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxCategory(e.target.value)}
                        placeholder="Зарплата, Еда, ЖКХ..."
                        className="w-full bg-input border-0 rounded-xl h-14 px-4 text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-muted-foreground block mb-2">Сумма</label>
                    <div className="relative">
                      <Input
                          value={txAmount}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTxAmount(e.target.value)}
                          placeholder="0"
                          inputMode="decimal"
                          className="w-full bg-input border-0 rounded-xl h-14 pl-4 pr-12 text-2xl font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[oklch(0.65_0.24_265)] shadow-none"
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground text-xl">₽</span>
                    </div>
                  </div>

                  <Button
                      onClick={handleAddTransaction}
                      className="w-full bg-[oklch(0.65_0.24_265)] text-white font-semibold h-14 rounded-xl hover:opacity-90 transition-all text-base"
                  >
                    Добавить
                  </Button>
                </div>
              </div>
            </div>
        )}

        <div className="h-20" />
      </div>
  );
}