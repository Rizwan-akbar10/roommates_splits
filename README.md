# SplitMate — Roommate Expense Splitter
> Built with Python Flask + SQLite + React (no build step needed)

## Project Structure
```
splitmate/
├── app.py              ← Flask server + all API routes
├── models.py           ← SQLAlchemy database models
├── requirements.txt    ← Python dependencies
├── splitmate.db        ← SQLite DB (auto-created on first run)
├── static/
│   └── app.js          ← Full React frontend (vanilla, no build needed)
├── templates/
│   └── index.html      ← HTML shell that loads app.js
└── .vscode/
    ├── launch.json     ← Run/debug config
    └── extensions.json ← Recommended extensions
```

## Quick Start (VS Code)

### 1. Open the project
```
File → Open Folder → select the splitmate/ folder
```

### 2. Create a virtual environment
```bash
# In VS Code terminal (Ctrl+`)
python -m venv venv

# Activate it:
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the app
```bash
python app.py
```
Or press **F5** (uses .vscode/launch.json).

### 5. Open in browser
```
http://localhost:5000
```

Demo accounts are auto-created:
| Email              | Password |
|--------------------|----------|
| alex@demo.com      | pass123  |
| sam@demo.com       | pass123  |
| jordan@demo.com    | pass123  |
| riley@demo.com     | pass123  |

---

## API Reference

### Auth
| Method | Endpoint           | Body                              |
|--------|--------------------|-----------------------------------|
| POST   | /api/auth/signup   | `{name, email, password}`         |
| POST   | /api/auth/login    | `{email, password}`               |
| POST   | /api/auth/logout   | —                                 |
| GET    | /api/auth/me       | —                                 |

### Groups
| Method | Endpoint                      | Body / Notes          |
|--------|-------------------------------|-----------------------|
| POST   | /api/groups                   | `{name}`              |
| GET    | /api/groups/:id               | Group + members       |
| GET    | /api/groups/:id/members       | Member list           |
| GET    | /api/groups/:id/balances      | Net balance per user  |
| GET    | /api/groups/:id/settlements   | Minimum transactions  |
| GET    | /api/groups/:id/stats         | Totals + breakdown    |
| POST   | /api/groups/:id/settle        | `{from_user, to_user, amount}` |

### Expenses
| Method | Endpoint                      | Body / Notes                   |
|--------|-------------------------------|--------------------------------|
| GET    | /api/groups/:id/expenses      | ?search=&category=&paid_by=    |
| POST   | /api/groups/:id/expenses      | `{title, amount, paid_by, split_type, splits, date, category}` |
| DELETE | /api/expenses/:id             | —                              |
| POST   | /api/expenses/:id/settle      | —                              |

---

## Core Logic — Balance Calculation

```python
# From models, for each unsettled expense:
# payer gets credit for (total - their own share)
# each other person is debited their share

def calculate_balances(group_id):
    net = {member.id: 0.0 for member in group.members}
    for expense in unsettled_expenses:
        for split in expense.splits:
            if split.user_id == expense.paid_by:
                net[expense.paid_by] += (expense.amount - split.amount)
            else:
                net[split.user_id] -= split.amount
    return net
```

**Settlement simplification** uses a greedy creditor/debtor matching algorithm to find the minimum number of transfers needed.

---

## Extending the App

### Add multi-currency support
1. Add a `currency` field to the `Expense` model
2. Fetch exchange rates from `exchangerate.host` or `open.er-api.com`
3. Normalize all amounts to a base currency before balance calculation

### Add PDF export
```bash
pip install reportlab
```
Then add a route `/api/groups/:id/export.pdf` that generates a statement.

### Deploy to production
```bash
pip install gunicorn
gunicorn app:app -w 4 -b 0.0.0.0:8000
```
Change `SECRET_KEY` and use PostgreSQL instead of SQLite for production.
