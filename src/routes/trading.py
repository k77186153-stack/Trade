from flask import Blueprint, request, jsonify
from flask_cors import cross_origin
from src.models.trading import db, Asset, Account, Trade, MarketData, SystemConfig, FinancialBox, TradeDirection, TradeStatus, TradeResult, AccountType
from src.models.user import User
from datetime import datetime, timedelta
import json
import random

trading_bp = Blueprint('trading', __name__)

# ===== ASSETS ROUTES =====

@trading_bp.route('/assets', methods=['GET'])
@cross_origin()
def get_assets():
    """Retorna lista de ativos disponíveis para trading"""
    try:
        assets = Asset.query.filter_by(is_active=True).all()
        return jsonify({
            'success': True,
            'data': [asset.to_dict() for asset in assets]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/assets', methods=['POST'])
@cross_origin()
def create_asset():
    """Cria um novo ativo"""
    try:
        data = request.get_json()
        
        asset = Asset(
            symbol=data['symbol'],
            name=data['name'],
            asset_type=data.get('asset_type', 'forex'),
            profit_percentage=data.get('profit_percentage', 85.0),
            volatility_level=data.get('volatility_level', 3)
        )
        
        db.session.add(asset)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': asset.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== ACCOUNTS ROUTES =====

@trading_bp.route('/accounts/<int:user_id>', methods=['GET'])
@cross_origin()
def get_user_accounts(user_id):
    """Retorna contas do usuário"""
    try:
        accounts = Account.query.filter_by(user_id=user_id).all()
        return jsonify({
            'success': True,
            'data': [account.to_dict() for account in accounts]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/accounts', methods=['POST'])
@cross_origin()
def create_account():
    """Cria uma nova conta"""
    try:
        data = request.get_json()
        
        account = Account(
            user_id=data['user_id'],
            account_type=AccountType(data.get('account_type', 'practice')),
            balance=data.get('balance', 10000.0 if data.get('account_type', 'practice') == 'practice' else 0.0)
        )
        
        db.session.add(account)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': account.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== TRADES ROUTES =====

@trading_bp.route('/trades', methods=['POST'])
@cross_origin()
def create_trade():
    """Cria uma nova operação de trading"""
    try:
        data = request.get_json()
        
        # Validar dados
        account = Account.query.get(data['account_id'])
        if not account:
            return jsonify({'success': False, 'error': 'Conta não encontrada'}), 404
        
        asset = Asset.query.get(data['asset_id'])
        if not asset:
            return jsonify({'success': False, 'error': 'Ativo não encontrado'}), 404
        
        investment_amount = float(data['investment_amount'])
        if account.balance < investment_amount:
            return jsonify({'success': False, 'error': 'Saldo insuficiente'}), 400
        
        # Calcular lucro esperado
        expected_profit = investment_amount * (asset.profit_percentage / 100)
        
        # Obter preço atual (simulado)
        current_price = get_current_price(asset.symbol)
        
        # Calcular tempo de expiração
        expiration_minutes = data.get('expiration_minutes', 1)
        expiration_time = datetime.utcnow() + timedelta(minutes=expiration_minutes)
        
        # Criar trade
        trade = Trade(
            account_id=data['account_id'],
            asset_id=data['asset_id'],
            direction=TradeDirection(data['direction']),
            investment_amount=investment_amount,
            expected_profit=expected_profit,
            entry_price=current_price,
            expiration_time=expiration_time
        )
        
        # Debitar valor da conta
        account.balance -= investment_amount
        
        db.session.add(trade)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': trade.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/trades/<int:account_id>', methods=['GET'])
@cross_origin()
def get_account_trades(account_id):
    """Retorna histórico de trades de uma conta"""
    try:
        trades = Trade.query.filter_by(account_id=account_id).order_by(Trade.created_at.desc()).all()
        return jsonify({
            'success': True,
            'data': [trade.to_dict() for trade in trades]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/trades/<int:trade_id>/close', methods=['POST'])
@cross_origin()
def close_trade(trade_id):
    """Fecha uma operação de trading"""
    try:
        trade = Trade.query.get(trade_id)
        if not trade:
            return jsonify({'success': False, 'error': 'Trade não encontrado'}), 404
        
        if trade.status != TradeStatus.OPEN:
            return jsonify({'success': False, 'error': 'Trade já foi fechado'}), 400
        
        # Obter preço atual
        current_price = get_current_price(trade.asset.symbol)
        
        # Determinar resultado baseado na direção e movimento do preço
        price_moved_up = current_price > trade.entry_price
        
        if (trade.direction == TradeDirection.BUY and price_moved_up) or \
           (trade.direction == TradeDirection.SELL and not price_moved_up):
            # Trade vencedor
            trade.result = TradeResult.WIN
            trade.profit_loss = trade.expected_profit
            trade.account.balance += trade.investment_amount + trade.expected_profit
        else:
            # Trade perdedor
            trade.result = TradeResult.LOSS
            trade.profit_loss = -trade.investment_amount
        
        trade.exit_price = current_price
        trade.status = TradeStatus.CLOSED
        trade.closed_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': trade.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== MARKET DATA ROUTES =====

@trading_bp.route('/market-data/<symbol>', methods=['GET'])
@cross_origin()
def get_market_data(symbol):
    """Retorna dados de mercado para um símbolo"""
    try:
        timeframe = request.args.get('timeframe', '1m')
        limit = int(request.args.get('limit', 100))
        
        asset = Asset.query.filter_by(symbol=symbol).first()
        if not asset:
            return jsonify({'success': False, 'error': 'Ativo não encontrado'}), 404
        
        market_data = MarketData.query.filter_by(
            asset_id=asset.id,
            timeframe=timeframe
        ).order_by(MarketData.timestamp.desc()).limit(limit).all()
        
        return jsonify({
            'success': True,
            'data': [data.to_dict() for data in reversed(market_data)]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/market-data', methods=['POST'])
@cross_origin()
def create_market_data():
    """Cria dados de mercado (usado pela simulação)"""
    try:
        data = request.get_json()
        
        market_data = MarketData(
            asset_id=data['asset_id'],
            timestamp=datetime.fromisoformat(data['timestamp']),
            open_price=data['open'],
            high_price=data['high'],
            low_price=data['low'],
            close_price=data['close'],
            volume=data.get('volume', 0.0),
            timeframe=data.get('timeframe', '1m')
        )
        
        db.session.add(market_data)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': market_data.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== SYSTEM CONFIG ROUTES =====

@trading_bp.route('/config', methods=['GET'])
@cross_origin()
def get_system_config():
    """Retorna configurações do sistema"""
    try:
        configs = SystemConfig.query.all()
        config_dict = {config.key: config.value for config in configs}
        return jsonify({
            'success': True,
            'data': config_dict
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@trading_bp.route('/config', methods=['POST'])
@cross_origin()
def update_system_config():
    """Atualiza configurações do sistema"""
    try:
        data = request.get_json()
        
        for key, value in data.items():
            config = SystemConfig.query.filter_by(key=key).first()
            if config:
                config.value = str(value)
                config.updated_at = datetime.utcnow()
            else:
                config = SystemConfig(key=key, value=str(value))
                db.session.add(config)
        
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Configurações atualizadas'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== FINANCIAL BOXES ROUTES =====

@trading_bp.route('/financial-boxes', methods=['GET'])
@cross_origin()
def get_financial_boxes():
    """Retorna estado das caixas financeiras"""
    try:
        boxes = FinancialBox.query.all()
        return jsonify({
            'success': True,
            'data': [box.to_dict() for box in boxes]
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

# ===== HELPER FUNCTIONS =====

def get_current_price(symbol):
    """Simula obtenção do preço atual de um ativo"""
    # Em produção, isso seria conectado à API real (Polygon.io, etc.)
    base_prices = {
        'EURUSD': 1.1850,
        'GBPUSD': 1.2650,
        'USDJPY': 110.50,
        'AAPL': 150.00,
        'MSFT': 300.00,
        'GOOGL': 2500.00
    }
    
    base_price = base_prices.get(symbol, 100.0)
    # Adiciona variação aleatória de ±0.1%
    variation = random.uniform(-0.001, 0.001)
    return base_price * (1 + variation)

def generate_ohlc_data(symbol, timeframe='1m', count=100):
    """Gera dados OHLC simulados para um símbolo"""
    current_price = get_current_price(symbol)
    data = []
    
    for i in range(count):
        timestamp = datetime.utcnow() - timedelta(minutes=count-i)
        
        # Simula movimento de preço
        open_price = current_price
        variation = random.uniform(-0.005, 0.005)  # ±0.5%
        close_price = open_price * (1 + variation)
        
        high_price = max(open_price, close_price) * (1 + random.uniform(0, 0.002))
        low_price = min(open_price, close_price) * (1 - random.uniform(0, 0.002))
        
        data.append({
            'timestamp': timestamp,
            'open': open_price,
            'high': high_price,
            'low': low_price,
            'close': close_price,
            'volume': random.uniform(1000, 10000)
        })
        
        current_price = close_price
    
    return data

