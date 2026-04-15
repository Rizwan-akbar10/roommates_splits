from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

# Many-to-many: users <-> groups
group_members = db.Table('group_members',
    db.Column('user_id',  db.Integer, db.ForeignKey('user.id'),  primary_key=True),
    db.Column('group_id', db.Integer, db.ForeignKey('group.id'), primary_key=True)
)

class User(db.Model):
    id           = db.Column(db.Integer, primary_key=True)
    name         = db.Column(db.String(80),  nullable=False)
    email        = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    created_at   = db.Column(db.DateTime, default=db.func.now())

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'email': self.email}


class Group(db.Model):
    id         = db.Column(db.Integer, primary_key=True)
    name       = db.Column(db.String(100), nullable=False)
    created_by = db.Column(db.Integer, db.ForeignKey('user.id'))
    created_at = db.Column(db.DateTime, default=db.func.now())
    members    = db.relationship('User', secondary=group_members, backref='groups')

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'created_by': self.created_by,
            'members': [m.to_dict() for m in self.members]
        }


class Expense(db.Model):
    id         = db.Column(db.Integer, primary_key=True)
    group_id   = db.Column(db.Integer, db.ForeignKey('group.id'), nullable=False)
    title      = db.Column(db.String(120), nullable=False)
    amount     = db.Column(db.Float,   nullable=False)
    paid_by    = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    split_type = db.Column(db.String(20), default='equal')
    category   = db.Column(db.String(50), default='Other')
    date       = db.Column(db.Date,    nullable=False)
    settled    = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=db.func.now())

    splits = db.relationship('ExpenseSplit', backref='expense', cascade='all, delete')
    payer  = db.relationship('User', foreign_keys=[paid_by])

    def to_dict(self):
        return {
            'id': self.id,
            'group_id': self.group_id,
            'title': self.title,
            'amount': self.amount,
            'paid_by': self.paid_by,
            'payer_name': self.payer.name if self.payer else '',
            'split_type': self.split_type,
            'category': self.category,
            'date': self.date.isoformat(),
            'settled': self.settled,
            'splits': {str(s.user_id): s.amount for s in self.splits}
        }


class ExpenseSplit(db.Model):
    id         = db.Column(db.Integer, primary_key=True)
    expense_id = db.Column(db.Integer, db.ForeignKey('expense.id'), nullable=False)
    user_id    = db.Column(db.Integer, db.ForeignKey('user.id'),    nullable=False)
    amount     = db.Column(db.Float,   nullable=False)

    user = db.relationship('User')


class Settlement(db.Model):
    id        = db.Column(db.Integer, primary_key=True)
    group_id  = db.Column(db.Integer, db.ForeignKey('group.id'), nullable=False)
    from_user = db.Column(db.Integer, db.ForeignKey('user.id'),  nullable=False)
    to_user   = db.Column(db.Integer, db.ForeignKey('user.id'),  nullable=False)
    amount    = db.Column(db.Float,   nullable=False)
    date      = db.Column(db.Date,    nullable=False)
    note      = db.Column(db.String(200))

    payer    = db.relationship('User', foreign_keys=[from_user])
    receiver = db.relationship('User', foreign_keys=[to_user])

    def to_dict(self):
        return {
            'id': self.id,
            'from_user': self.from_user,
            'to_user': self.to_user,
            'amount': self.amount,
            'date': self.date.isoformat()
        }
