from flask import Flask, request, jsonify, render_template, session
from flask_cors import CORS
from models import db, User, Group, Expense, ExpenseSplit, Settlement
from datetime import datetime
import os

app = Flask(__name__)
app.config['SECRET_KEY'] = 'splitmate-secret-key-change-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///splitmate.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

CORS(app)
db.init_app(app)

# ─── Serve Frontend ─────────────────────────────────────────────────────────

@app.route('/')
def index():
    return render_template('index.html')

# ─── Auth ────────────────────────────────────────────────────────────────────

@app.route('/api/auth/signup', methods=['POST'])
def signup():
    data = request.json
    if not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Name, email and password required'}), 400
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    user = User(name=data['name'], email=data['email'])
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()
    session['user_id'] = user.id
    return jsonify(user.to_dict()), 201

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(email=data.get('email')).first()
    if not user or not user.check_password(data.get('password', '')):
        return jsonify({'error': 'Invalid email or password'}), 401
    session['user_id'] = user.id
    return jsonify(user.to_dict())

@app.route('/api/auth/logout', methods=['POST'])
def logout():
    session.pop('user_id', None)
    return jsonify({'message': 'Logged out'})

@app.route('/api/auth/me')
def me():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not authenticated'}), 401
    user = User.query.get(user_id)
    return jsonify(user.to_dict() if user else {'error': 'User not found'})

# ─── Groups ──────────────────────────────────────────────────────────────────

@app.route('/api/groups', methods=['POST'])
def create_group():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.json
    group = Group(name=data['name'], created_by=user_id)
    group.members.append(User.query.get(user_id))
    db.session.add(group)
    db.session.commit()
    return jsonify(group.to_dict()), 201

@app.route('/api/groups/<int:group_id>/join', methods=['POST'])
def join_group():
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not authenticated'}), 401
    group = Group.query.get_or_404(group_id)
    user = User.query.get(user_id)
    if user not in group.members:
        group.members.append(user)
        db.session.commit()
    return jsonify(group.to_dict())

@app.route('/api/groups/<int:group_id>')
def get_group(group_id):
    group = Group.query.get_or_404(group_id)
    return jsonify(group.to_dict())

@app.route('/api/groups/<int:group_id>/members')
def get_members(group_id):
    group = Group.query.get_or_404(group_id)
    return jsonify([m.to_dict() for m in group.members])

# ─── Expenses ────────────────────────────────────────────────────────────────

@app.route('/api/groups/<int:group_id>/expenses', methods=['GET'])
def get_expenses(group_id):
    search = request.args.get('search', '')
    category = request.args.get('category', '')
    paid_by = request.args.get('paid_by', '')

    query = Expense.query.filter_by(group_id=group_id)
    if search:
        query = query.filter(Expense.title.ilike(f'%{search}%'))
    if category:
        query = query.filter_by(category=category)
    if paid_by:
        query = query.filter_by(paid_by=int(paid_by))

    expenses = query.order_by(Expense.date.desc()).all()
    return jsonify([e.to_dict() for e in expenses])

@app.route('/api/groups/<int:group_id>/expenses', methods=['POST'])
def add_expense(group_id):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.json

    expense = Expense(
        group_id=group_id,
        title=data['title'],
        amount=float(data['amount']),
        paid_by=int(data['paid_by']),
        split_type=data.get('split_type', 'equal'),
        category=data.get('category', 'Other'),
        date=datetime.strptime(data['date'], '%Y-%m-%d').date(),
        settled=False
    )
    db.session.add(expense)
    db.session.flush()

    splits = data.get('splits', {})
    for uid_str, amount in splits.items():
        split = ExpenseSplit(
            expense_id=expense.id,
            user_id=int(uid_str),
            amount=float(amount)
        )
        db.session.add(split)

    db.session.commit()
    return jsonify(expense.to_dict()), 201

@app.route('/api/expenses/<int:expense_id>', methods=['DELETE'])
def delete_expense(expense_id):
    expense = Expense.query.get_or_404(expense_id)
    ExpenseSplit.query.filter_by(expense_id=expense_id).delete()
    db.session.delete(expense)
    db.session.commit()
    return jsonify({'message': 'Deleted'})

@app.route('/api/expenses/<int:expense_id>/settle', methods=['POST'])
def settle_expense(expense_id):
    expense = Expense.query.get_or_404(expense_id)
    expense.settled = True
    db.session.commit()
    return jsonify(expense.to_dict())

# ─── Balances ────────────────────────────────────────────────────────────────

@app.route('/api/groups/<int:group_id>/balances')
def get_balances(group_id):
    group = Group.query.get_or_404(group_id)
    balances = calculate_balances(group_id)
    return jsonify(balances)

@app.route('/api/groups/<int:group_id>/settlements')
def get_settlements(group_id):
    balances = calculate_balances(group_id)
    settlements = compute_settlements(balances, group_id)
    return jsonify(settlements)

# ─── Settlements ─────────────────────────────────────────────────────────────

@app.route('/api/groups/<int:group_id>/settle', methods=['POST'])
def record_settlement(group_id):
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Not authenticated'}), 401
    data = request.json
    settlement = Settlement(
        group_id=group_id,
        from_user=int(data['from_user']),
        to_user=int(data['to_user']),
        amount=float(data['amount']),
        date=datetime.utcnow().date()
    )
    db.session.add(settlement)

    # Mark related expenses as settled
    expenses = Expense.query.filter_by(group_id=group_id, settled=False,
                                        paid_by=data['to_user']).all()
    remaining = float(data['amount'])
    for exp in expenses:
        split = ExpenseSplit.query.filter_by(
            expense_id=exp.id, user_id=int(data['from_user'])
        ).first()
        if split and split.amount > 0:
            exp.settled = True
            remaining -= split.amount
            if remaining <= 0.01:
                break

    db.session.commit()
    return jsonify({'message': 'Settlement recorded'})

# ─── Stats ───────────────────────────────────────────────────────────────────

@app.route('/api/groups/<int:group_id>/stats')
def get_stats(group_id):
    expenses = Expense.query.filter_by(group_id=group_id).all()
    total = sum(e.amount for e in expenses)
    unsettled = sum(e.amount for e in expenses if not e.settled)
    by_category = {}
    for exp in expenses:
        by_category[exp.category] = by_category.get(exp.category, 0) + exp.amount
    return jsonify({
        'total_spend': round(total, 2),
        'unsettled': round(unsettled, 2),
        'transaction_count': len(expenses),
        'by_category': by_category
    })

# ─── Core Logic ──────────────────────────────────────────────────────────────

def calculate_balances(group_id):
    """Calculate net balance per user (positive = owed money, negative = owes money)."""
    group = Group.query.get(group_id)
    net = {m.id: 0.0 for m in group.members}

    expenses = Expense.query.filter_by(group_id=group_id, settled=False).all()
    for exp in expenses:
        splits = ExpenseSplit.query.filter_by(expense_id=exp.id).all()
        for split in splits:
            if split.user_id == exp.paid_by:
                net[exp.paid_by] = net.get(exp.paid_by, 0) + (exp.amount - split.amount)
            else:
                net[split.user_id] = net.get(split.user_id, 0) - split.amount

    return {str(uid): round(bal, 2) for uid, bal in net.items()}

def compute_settlements(balances, group_id):
    """Compute minimum transactions to settle all debts."""
    group = Group.query.get(group_id)
    user_map = {str(m.id): m for m in group.members}

    creditors = [{'user': user_map[uid].to_dict(), 'amount': bal}
                 for uid, bal in balances.items() if bal > 0.01]
    debtors = [{'user': user_map[uid].to_dict(), 'amount': -bal}
               for uid, bal in balances.items() if bal < -0.01]

    creditors = [dict(c) for c in creditors]
    debtors = [dict(d) for d in debtors]
    transactions = []
    ci = di = 0

    while ci < len(creditors) and di < len(debtors):
        amount = min(creditors[ci]['amount'], debtors[di]['amount'])
        transactions.append({
            'from': debtors[di]['user'],
            'to': creditors[ci]['user'],
            'amount': round(amount, 2)
        })
        creditors[ci]['amount'] -= amount
        debtors[di]['amount'] -= amount
        if creditors[ci]['amount'] < 0.01:
            ci += 1
        if debtors[di]['amount'] < 0.01:
            di += 1

    return transactions

# ─── Seed Demo Data ──────────────────────────────────────────────────────────

def seed_demo():
    """Create demo users and group if DB is empty."""
    if User.query.first():
        return

    users_data = [
        ('Alex',   'alex@demo.com',   'pass123'),
        ('Sam',    'sam@demo.com',    'pass123'),
        ('Jordan', 'jordan@demo.com', 'pass123'),
        ('Riley',  'riley@demo.com',  'pass123'),
    ]
    users = []
    for name, email, pw in users_data:
        u = User(name=name, email=email)
        u.set_password(pw)
        db.session.add(u)
        users.append(u)
    db.session.flush()

    group = Group(name='The Apartment', created_by=users[0].id)
    for u in users:
        group.members.append(u)
    db.session.add(group)
    db.session.flush()

    sample_expenses = [
        ('Monthly Rent',       2400, 0, 'equal', 'Rent',          '2026-04-01'),
        ('Weekly Groceries',    180, 1, 'equal', 'Groceries',     '2026-04-05'),
        ('Netflix & Spotify',    36, 2, 'equal', 'Entertainment', '2026-04-07'),
        ('Electricity Bill',    120, 0, 'equal', 'Utilities',     '2026-04-09'),
        ('Takeout Pizza',        80, 3, 'custom','Dining',         '2026-04-11'),
    ]

    for title, amount, payer_idx, split_type, cat, date_str in sample_expenses:
        exp = Expense(
            group_id=group.id,
            title=title,
            amount=amount,
            paid_by=users[payer_idx].id,
            split_type=split_type,
            category=cat,
            date=datetime.strptime(date_str, '%Y-%m-%d').date(),
            settled=False
        )
        db.session.add(exp)
        db.session.flush()

        if split_type == 'equal':
            per = round(amount / len(users), 2)
            for u in users:
                db.session.add(ExpenseSplit(expense_id=exp.id, user_id=u.id, amount=per))
        else:
            custom = {0: 30, 1: 10, 2: 30, 3: 10}
            for i, u in enumerate(users):
                db.session.add(ExpenseSplit(expense_id=exp.id, user_id=u.id, amount=custom[i]))

    db.session.commit()
    print("✅ Demo data seeded — login with alex@demo.com / pass123")

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        seed_demo()
    app.run(debug=True, port=5000)
