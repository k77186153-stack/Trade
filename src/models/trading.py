from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
from enum import Enum
import json
from .user import db

class AccountType(Enum):
    PRACTICE = "practice"
    REAL = "real"

class TradeDirection(Enum):
    BUY = "buy"
    SELL = "sell"

class TradeStatus(Enum):
    OPEN = "open"
    CLOSED = "closed"
    EXPIRED = "expired"

class TradeResult(Enum):
    WIN = "win"
    LOSS = "loss"
    PENDING = "pending"

class Account(db.Model):
    __tablename__ = 'accounts'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    account_type = db.Column(db.Enum(AccountType), nullable=False, default=AccountType.PRACTICE)
    balance = db.Column(db.Float, nullable=False, default=10000.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relacionamentos
    trades = db.relationship('Trade', backref='account', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'account_type': self.account_type.value,
            'balance': self.balance,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class Asset(db.Model):
    __tablename__ = 'assets'
    
    id = db.Column(db.Integer, primary_key=True)
    symbol = db.Column(db.String(20), unique=True, nullable=False)  # e.g., EURUSD, AAPL
    name = db.Column(db.String(100), nullable=False)  # e.g., Euro/US Dollar, Apple Inc.
    asset_type = db.Column(db.String(20), nullable=False)  # forex, stock, crypto, commodity
    is_active = db.Column(db.Boolean, default=True)
    profit_percentage = db.Column(db.Float, default=85.0)  # Percentual de lucro padrão
    volatility_level = db.Column(db.Integer, default=3)  # 1-5 (baixa a alta volatilidade)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relacionamentos
    trades = db.relationship('Trade', backref='asset', lazy=True)
    market_data = db.relationship('MarketData', backref='asset', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'symbol': self.symbol,
            'name': self.name,
            'asset_type': self.asset_type,
            'is_active': self.is_active,
            'profit_percentage': self.profit_percentage,
            'volatility_level': self.volatility_level,
            'created_at': self.created_at.isoformat()
        }

class Trade(db.Model):
    __tablename__ = 'trades'
    
    id = db.Column(db.Integer, primary_key=True)
    account_id = db.Column(db.Integer, db.ForeignKey('accounts.id'), nullable=False)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), nullable=False)
    direction = db.Column(db.Enum(TradeDirection), nullable=False)
    investment_amount = db.Column(db.Float, nullable=False)
    expected_profit = db.Column(db.Float, nullable=False)
    entry_price = db.Column(db.Float, nullable=False)
    exit_price = db.Column(db.Float, nullable=True)
    expiration_time = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.Enum(TradeStatus), default=TradeStatus.OPEN)
    result = db.Column(db.Enum(TradeResult), default=TradeResult.PENDING)
    profit_loss = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    closed_at = db.Column(db.DateTime, nullable=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'account_id': self.account_id,
            'asset_id': self.asset_id,
            'asset_symbol': self.asset.symbol if self.asset else None,
            'direction': self.direction.value,
            'investment_amount': self.investment_amount,
            'expected_profit': self.expected_profit,
            'entry_price': self.entry_price,
            'exit_price': self.exit_price,
            'expiration_time': self.expiration_time.isoformat(),
            'status': self.status.value,
            'result': self.result.value,
            'profit_loss': self.profit_loss,
            'created_at': self.created_at.isoformat(),
            'closed_at': self.closed_at.isoformat() if self.closed_at else None
        }

class MarketData(db.Model):
    __tablename__ = 'market_data'
    
    id = db.Column(db.Integer, primary_key=True)
    asset_id = db.Column(db.Integer, db.ForeignKey('assets.id'), nullable=False)
    timestamp = db.Column(db.DateTime, nullable=False)
    open_price = db.Column(db.Float, nullable=False)
    high_price = db.Column(db.Float, nullable=False)
    low_price = db.Column(db.Float, nullable=False)
    close_price = db.Column(db.Float, nullable=False)
    volume = db.Column(db.Float, default=0.0)
    timeframe = db.Column(db.String(10), nullable=False)  # 1s, 5s, 1m, 5m, etc.
    
    def to_dict(self):
        return {
            'id': self.id,
            'asset_id': self.asset_id,
            'asset_symbol': self.asset.symbol if self.asset else None,
            'timestamp': self.timestamp.isoformat(),
            'open': self.open_price,
            'high': self.high_price,
            'low': self.low_price,
            'close': self.close_price,
            'volume': self.volume,
            'timeframe': self.timeframe
        }

class SystemConfig(db.Model):
    __tablename__ = 'system_config'
    
    id = db.Column(db.Integer, primary_key=True)
    key = db.Column(db.String(100), unique=True, nullable=False)
    value = db.Column(db.Text, nullable=False)
    description = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'key': self.key,
            'value': self.value,
            'description': self.description,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }

class FinancialBox(db.Model):
    __tablename__ = 'financial_boxes'
    
    id = db.Column(db.Integer, primary_key=True)
    box_type = db.Column(db.String(50), nullable=False)  # user_payments, emergency_reserve, owner_profit
    balance = db.Column(db.Float, nullable=False, default=0.0)
    description = db.Column(db.Text)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        return {
            'id': self.id,
            'box_type': self.box_type,
            'balance': self.balance,
            'description': self.description,
            'updated_at': self.updated_at.isoformat()
        }

