import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { Wallet, Plus, Target, ReceiptText, LogOut, Leaf, TrendingUp, Trash2, CheckCircle2, Sparkles, Upload } from 'lucide-react';
import './style.css';

const url = 'https://wdkgmjeprerfxgvqvxcv.supabase.co';
const key = 'sb_publishable_O6RJkyi-AF0uED2JGJj0Pw_Elm6UjKY';
const supabase = createClient(url, key);

const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(n) || 0);
const CATEGORIES = ['Everyday', 'Bills', 'Groceries', 'Gas', 'Eating Out', 'Shopping', 'Self-Care', 'Savings'];

function Auth() {
  const [mode, setMode] = useState('signup');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password, options: { data: { name } } });
        if (error) throw error;
        setMsg('Check your email to confirm your account, then sign in.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-wrap">
      <div className="auth-card">
        <div className="brand-mark"><Leaf size={24} /></div>
        <div className="eyebrow">A luxury earthy money headquarters</div>
        <h1 className="auth-title">The Brownstone<br /><em>Budget</em></h1>
        <p className="auth-sub">Make room for the life you're saving for.</p>

        <div className="seg">
          <button type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => setMode('signup')}>Create account</button>
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Log in</button>
        </div>

        <form onSubmit={submit}>
          {mode === 'signup' && (
            <>
              <label className="field">Your name</label>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" required />
            </>
          )}
          <label className="field">Email address</label>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
          <label className="field">Password</label>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          <button className="btn btn-primary" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'signup' ? 'Create my account' : 'Sign in'}
          </button>
        </form>
        {msg && <div className="msg">{msg}</div>}
      </div>
    </main>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('overview');
  const [tx, setTx] = useState([]);
  const [goals, setGoals] = useState([]);
  const [bills, setBills] = useState([]);
  const [notice, setNotice] = useState('');

  // Forms
  const [tform, setTform] = useState({ kind: 'expense', description: '', amount: '', category: 'Everyday', date: new Date().toISOString().slice(0, 10) });
  const [gform, setGform] = useState({ name: '', target: '', saved: '0', due_date: '' });
  const [bform, setBform] = useState({ name: '', amount: '', due_date: new Date().toISOString().slice(0, 10) });

  // Payday Blueprint
  const [paycheck, setPaycheck] = useState('1200');
  const [alloc, setAlloc] = useState({ bills: '400', spending: '300', savings: '300', cushion: '0' });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (user) loadAll();
  }, [user]);

  async function loadAll() {
    const [t, g, b] = await Promise.all([
      supabase.from('transactions').select('*').order('date', { ascending: false }),
      supabase.from('goals').select('*').order('created_at', { ascending: false }),
      supabase.from('bills').select('*').order('due_date', { ascending: true })
    ]);
    if (t.data) setTx(t.data);
    if (g.data) setGoals(g.data);
    if (b.data) setBills(b.data);
  }

  function flash(text) {
    setNotice(text);
    setTimeout(() => setNotice(''), 3500);
  }

  // Totals
  const totals = useMemo(() => {
    const income = tx.filter(x => x.kind === 'income').reduce((a, x) => a + Number(x.amount), 0);
    const spending = tx.filter(x => x.kind === 'expense').reduce((a, x) => a + Number(x.amount), 0);
    const available = income - spending;
    const unpaidBills = bills.filter(b => !b.paid).reduce((a, b) => a + Number(b.amount), 0);
    const safeToSpend = available - unpaidBills;
    const totalSaved = goals.reduce((a, g) => a + Number(g.saved), 0);
    return { income, spending, available, unpaidBills, safeToSpend, totalSaved };
  }, [tx, bills, goals]);

  const byCategory = useMemo(() => {
    const map = {};
    tx.filter(x => x.kind === 'expense').forEach(x => {
      map[x.category || 'Everyday'] = (map[x.category || 'Everyday'] || 0) + Number(x.amount);
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [tx]);

  async function addTx(e) {
    e.preventDefault();
    const { error } = await supabase.from('transactions').insert({ ...tform, amount: Number(tform.amount), user_id: user.id });
    if (!error) {
      setTform({ ...tform, description: '', amount: '' });
      loadAll();
      flash('Transaction saved!');
    }
  }

  async function deleteTx(id) {
    await supabase.from('transactions').delete().eq('id', id);
    loadAll();
  }

  async function importCSV(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).slice(1).filter(Boolean);
    const rows = [];
    for (const line of lines) {
      const cols = line.split(',').map(c => c.replace(/^"|"$/g, '').trim());
      if (cols.length >= 3) {
        const amt = parseFloat(cols[2]);
        if (!isNaN(amt) && amt !== 0) {
          rows.push({
            user_id: user.id,
            date: /^\d{4}-\d{2}-\d{2}$/.test(cols[0]) ? cols[0] : new Date().toISOString().slice(0, 10),
            description: cols[1] || 'Imported item',
            amount: Math.abs(amt),
            kind: amt > 0 ? 'income' : 'expense',
            category: cols[3] || 'Everyday'
          });
        }
      }
    }
    if (rows.length) {
      await supabase.from('transactions').insert(rows);
      loadAll();
      flash(`Imported ${rows.length} transactions!`);
    } else {
      flash('No valid rows found. Use columns: date,description,amount,category');
    }
  }

  async function addGoal(e) {
    e.preventDefault();
    const { error } = await supabase.from('goals').insert({
      user_id: user.id,
      name: gform.name,
      target: Number(gform.target),
      saved: Number(gform.saved) || 0,
      due_date: gform.due_date || null
    });
    if (!error) {
      setGform({ name: '', target: '', saved: '0', due_date: '' });
      loadAll();
      flash('Savings goal created!');
    }
  }

  async function bumpGoal(goal, delta) {
    const next = Math.max(0, Number(goal.saved) + delta);
    await supabase.from('goals').update({ saved: next }).eq('id', goal.id);
    loadAll();
    if (next >= Number(goal.target) && Number(goal.saved) < Number(goal.target)) {
      flash(`✨ Milestone hit! You reached 100% of "${goal.name}"!`);
    }
  }

  async function deleteGoal(id) {
    await supabase.from('goals').delete().eq('id', id);
    loadAll();
  }

  async function addBill(e) {
    e.preventDefault();
    const { error } = await supabase.from('bills').insert({ ...bform, amount: Number(bform.amount), paid: false, user_id: user.id });
    if (!error) {
      setBform({ name: '', amount: '', due_date: new Date().toISOString().slice(0, 10) });
      loadAll();
      flash('Bill added!');
    }
  }

  async function toggleBill(bill) {
    const newPaid = !bill.paid;
    await supabase.from('bills').update({ paid: newPaid }).eq('id', bill.id);
    if (newPaid) {
      await supabase.from('transactions').insert({
        user_id: user.id,
        kind: 'expense',
        description: `${bill.name} (Bill Paid)`,
        amount: Number(bill.amount),
        category: 'Bills',
        date: new Date().toISOString().slice(0, 10)
      });
      flash(`${bill.name} marked paid & logged as an expense!`);
    }
    loadAll();
  }

  async function deleteBill(id) {
    await supabase.from('bills').delete().eq('id', id);
    loadAll();
  }

  function billStatus(bill) {
    if (bill.paid) return { label: 'Paid', cls: 'badge-paid' };
    const today = new Date().toISOString().slice(0, 10);
    if (bill.due_date < today) return { label: 'Overdue', cls: 'badge-overdue' };
    return { label: 'Due Soon', cls: 'badge-soon' };
  }

  const assignedTotal = Object.values(alloc).reduce((a, v) => a + (Number(v) || 0), 0);
  const leftToAssign = (Number(paycheck) || 0) - assignedTotal;

  if (!user) return <Auth />;

  return (
    <div className="app">
      <header className="top-banner">
        <div className="top-inner">
          <div className="brand-row">
            <div className="brand-mark" style={{ margin: 0 }}><Leaf size={22} /></div>
            <div>
              <h1>The Brownstone <em>Budget</em></h1>
              <div className="brand-sub">Welcome back, {user.user_metadata?.name || 'friend'}</div>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={() => supabase.auth.signOut()}>
            <LogOut size={15} /> Log out
          </button>
        </div>
      </header>

      <main className="container">
        <nav className="nav">
          <button className={tab === 'overview' ? 'active' : ''} onClick={() => setTab('overview')}><Wallet size={15} /> Overview</button>
          <button className={tab === 'payday' ? 'active' : ''} onClick={() => setTab('payday')}><Sparkles size={15} /> Payday Plan</button>
          <button className={tab === 'transactions' ? 'active' : ''} onClick={() => setTab('transactions')}><TrendingUp size={15} /> Transactions</button>
          <button className={tab === 'goals' ? 'active' : ''} onClick={() => setTab('goals')}><Target size={15} /> Goals</button>
          <button className={tab === 'bills' ? 'active' : ''} onClick={() => setTab('bills')}><ReceiptText size={15} /> Bills</button>
        </nav>

        {notice && <div className="celebrate">{notice}</div>}

        {tab === 'overview' && (
          <>
            <div className="grid-4">
              <div className="card hero-card">
                <div className="stat-label">Safe to Spend</div>
                <div className="stat-val">{money(totals.safeToSpend)}</div>
                <div style={{ fontSize: 12, color: 'var(--gold-light)', marginTop: 4 }}>After unpaid bills</div>
              </div>
              <div className="card">
                <div className="stat-label">Monthly Income</div>
                <div className="stat-val" style={{ color: 'var(--forest)' }}>{money(totals.income)}</div>
              </div>
              <div className="card">
                <div className="stat-label">Total Spending</div>
                <div className="stat-val" style={{ color: 'var(--terracotta)' }}>{money(totals.spending)}</div>
              </div>
              <div className="card">
                <div className="stat-label">Total Saved</div>
                <div className="stat-val" style={{ color: '#9c782d' }}>{money(totals.totalSaved)}</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h3 style={{ marginBottom: 14 }}>Spending Breakdown</h3>
                {byCategory.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: 14 }}>Add an expense to see your category breakdown.</p>
                ) : (
                  byCategory.map(([cat, amt]) => {
                    const pct = totals.spending ? Math.min(100, (amt / totals.spending) * 100) : 0;
                    return (
                      <div key={cat} style={{ marginBottom: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                          <span>{cat}</span><span>{money(amt)} ({pct.toFixed(0)}%)</span>
                        </div>
                        <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="leopard-border">
                <div className="card">
                  <h3 style={{ marginBottom: 12 }}>Top Savings Goals</h3>
                  {goals.length === 0 ? (
                    <p style={{ color: 'var(--muted)', fontSize: 14 }}>No goals yet. Add your car, apartment, or trip goal!</p>
                  ) : (
                    goals.slice(0, 3).map(g => {
                      const pct = Math.min(100, (Number(g.saved) / Number(g.target)) * 100);
                      return (
                        <div key={g.id} style={{ marginBottom: 14 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                            <span>{g.name}</span><span>{money(g.saved)} / {money(g.target)}</span>
                          </div>
                          <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {tab === 'payday' && (
          <div className="leopard-border">
            <div className="card">
              <h2 style={{ marginBottom: 6 }}>Payday Blueprint</h2>
              <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 0 }}>Assign every dollar of your paycheck until you hit $0 left.</p>
              <div className="form-grid" style={{ marginBottom: 18 }}>
                <div>
                  <label className="field">Paycheck Amount ($)</label>
                  <input type="number" value={paycheck} onChange={e => setPaycheck(e.target.value)} />
                </div>
                <div>
                  <label className="field">Bills</label>
                  <input type="number" value={alloc.bills} onChange={e => setAlloc({ ...alloc, bills: e.target.value })} />
                </div>
                <div>
                  <label className="field">Everyday Spending</label>
                  <input type="number" value={alloc.spending} onChange={e => setAlloc({ ...alloc, spending: e.target.value })} />
                </div>
                <div>
                  <label className="field">Savings Goals</label>
                  <input type="number" value={alloc.savings} onChange={e => setAlloc({ ...alloc, savings: e.target.value })} />
                </div>
                <div>
                  <label className="field">Buffer / Fun Money</label>
                  <input type="number" value={alloc.cushion} onChange={e => setAlloc({ ...alloc, cushion: e.target.value })} />
                </div>
              </div>
              <div className="celebrate" style={{ fontSize: 16 }}>
                {leftToAssign === 0
                  ? '✨ Every dollar is assigned! You’re ready for payday.'
                  : leftToAssign > 0
                    ? `${money(leftToAssign)} left to assign`
                    : `${money(Math.abs(leftToAssign))} over your paycheck`}
              </div>
            </div>
          </div>
        )}

        {tab === 'transactions' && (
          <div className="card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <h3>Add Transaction</h3>
              <label className="file-label">
                <Upload size={14} /> Import Bank CSV
                <input type="file" accept=".csv" onChange={importCSV} />
              </label>
            </div>
            <form onSubmit={addTx} className="form-grid" style={{ marginBottom: 20 }}>
              <select value={tform.kind} onChange={e => setTform({ ...tform, kind: e.target.value })}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
              <input placeholder="Description" value={tform.description} onChange={e => setTform({ ...tform, description: e.target.value })} required />
              <input type="number" step="0.01" placeholder="Amount" value={tform.amount} onChange={e => setTform({ ...tform, amount: e.target.value })} required />
              <select value={tform.category} onChange={e => setTform({ ...tform, category: e.target.value })}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <input type="date" value={tform.date} onChange={e => setTform({ ...tform, date: e.target.value })} required />
              <button className="btn btn-gold" style={{ marginBottom: 14 }}><Plus size={16} /> Add</button>
            </form>

            {tx.map(item => (
              <div key={item.id} className="list-item">
                <div>
                  <strong>{item.description}</strong>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{item.category} · {item.date}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ color: item.kind === 'income' ? 'var(--forest)' : 'var(--terracotta)' }}>
                    {item.kind === 'income' ? '+' : '-'}{money(item.amount)}
                  </strong>
                  <button className="icon-btn" onClick={() => deleteTx(item.id)}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'goals' && (
          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Savings Goals</h3>
            <form onSubmit={addGoal} className="form-grid" style={{ marginBottom: 22 }}>
              <input placeholder="Goal name (Car, Apartment...)" value={gform.name} onChange={e => setGform({ ...gform, name: e.target.value })} required />
              <input type="number" step="0.01" placeholder="Target ($)" value={gform.target} onChange={e => setGform({ ...gform, target: e.target.value })} required />
              <input type="number" step="0.01" placeholder="Already saved ($)" value={gform.saved} onChange={e => setGform({ ...gform, saved: e.target.value })} />
              <button className="btn btn-gold" style={{ marginBottom: 14 }}><Plus size={16} /> Add Goal</button>
            </form>

            <div className="grid-2">
              {goals.map(g => {
                const pct = Math.min(100, (Number(g.saved) / Number(g.target)) * 100);
                return (
                  <div key={g.id} className="leopard-border">
                    <div className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4>{g.name}</h4>
                        <span className="badge badge-soon">{pct.toFixed(0)}%</span>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{money(g.saved)} of {money(g.target)}</div>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <button className="btn btn-gold" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => bumpGoal(g, 25)}>+$25</button>
                        <button className="btn btn-gold" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => bumpGoal(g, 100)}>+$100</button>
                        <button className="icon-btn" style={{ marginLeft: 'auto' }} onClick={() => deleteGoal(g.id)}><Trash2 size={14} /></button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'bills' && (
          <div className="card">
            <h3 style={{ marginBottom: 14 }}>Bills & Due Dates</h3>
            <form onSubmit={addBill} className="form-grid" style={{ marginBottom: 20 }}>
              <input placeholder="Bill name (Phone, Car...)" value={bform.name} onChange={e => setBform({ ...bform, name: e.target.value })} required />
              <input type="number" step="0.01" placeholder="Amount ($)" value={bform.amount} onChange={e => setBform({ ...bform, amount: e.target.value })} required />
              <input type="date" value={bform.due_date} onChange={e => setBform({ ...bform, due_date: e.target.value })} required />
              <button className="btn btn-gold" style={{ marginBottom: 14 }}><Plus size={16} /> Add Bill</button>
            </form>

            {bills.map(b => {
              const st = billStatus(b);
              return (
                <div key={b.id} className="list-item">
                  <div>
                    <strong>{b.name}</strong> <span className={`badge ${st.cls}`}>{st.label}</span>
                    <div style={{ fontSize: 12, color: 'var(--muted)' }}>Due {b.due_date}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong>{money(b.amount)}</strong>
                    <button className="icon-btn" title="Mark Paid/Unpaid" onClick={() => toggleBill(b)}>
                      <CheckCircle2 size={16} color={b.paid ? '#243b2e' : '#a89a8c'} />
                    </button>
                    <button className="icon-btn" onClick={() => deleteBill(b.id)}><Trash2 size={14} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
