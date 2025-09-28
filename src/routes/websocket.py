from flask import Blueprint
from flask_socketio import SocketIO, emit, join_room, leave_room
import threading
import time
import random
from datetime import datetime
from src.models.trading import Asset, MarketData
import json

websocket_bp = Blueprint('websocket', __name__)

# Instância global do SocketIO (será inicializada no main.py)
socketio = None

# Dicionário para armazenar preços atuais dos ativos
current_prices = {}

# Thread para simulação de dados em tempo real
simulation_thread = None
simulation_running = False

def init_websocket(app):
    """Inicializa o WebSocket com a aplicação Flask"""
    global socketio
    socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')
    
    # Registrar eventos
    socketio.on_event('connect', handle_connect)
    socketio.on_event('disconnect', handle_disconnect)
    socketio.on_event('subscribe', handle_subscribe)
    socketio.on_event('unsubscribe', handle_unsubscribe)
    
    # Inicializar preços base
    initialize_base_prices()
    
    # Iniciar simulação de dados
    start_market_simulation()
    
    return socketio

def handle_connect():
    """Manipula conexão de cliente WebSocket"""
    print(f"Cliente conectado: {request.sid}")
    emit('status', {
        'event': 'connected',
        'message': 'Conectado ao servidor de trading',
        'timestamp': datetime.utcnow().isoformat()
    })

def handle_disconnect():
    """Manipula desconexão de cliente WebSocket"""
    print(f"Cliente desconectado: {request.sid}")

def handle_subscribe(data):
    """Manipula inscrição em canais de dados"""
    try:
        symbols = data.get('symbols', [])
        for symbol in symbols:
            room = f"market_data_{symbol}"
            join_room(room)
            
            # Enviar dados atuais imediatamente
            if symbol in current_prices:
                emit('market_data', {
                    'symbol': symbol,
                    'price': current_prices[symbol],
                    'timestamp': datetime.utcnow().isoformat()
                })
        
        emit('subscription_status', {
            'status': 'success',
            'symbols': symbols,
            'message': f'Inscrito em {len(symbols)} símbolos'
        })
    except Exception as e:
        emit('subscription_status', {
            'status': 'error',
            'message': str(e)
        })

def handle_unsubscribe(data):
    """Manipula cancelamento de inscrição em canais"""
    try:
        symbols = data.get('symbols', [])
        for symbol in symbols:
            room = f"market_data_{symbol}"
            leave_room(room)
        
        emit('subscription_status', {
            'status': 'success',
            'message': f'Cancelada inscrição em {len(symbols)} símbolos'
        })
    except Exception as e:
        emit('subscription_status', {
            'status': 'error',
            'message': str(e)
        })

def initialize_base_prices():
    """Inicializa preços base dos ativos"""
    global current_prices
    
    base_prices = {
        'EURUSD': 1.1850,
        'GBPUSD': 1.2650,
        'USDJPY': 110.50,
        'USDCHF': 0.9200,
        'AUDUSD': 0.7350,
        'USDCAD': 1.2500,
        'NZDUSD': 0.6850,
        'AAPL': 150.00,
        'MSFT': 300.00,
        'GOOGL': 2500.00,
        'AMZN': 3200.00,
        'TSLA': 800.00,
        'BTCUSD': 45000.00,
        'ETHUSD': 3000.00,
        'XAUUSD': 1800.00,  # Ouro
        'XAGUSD': 25.00     # Prata
    }
    
    current_prices.update(base_prices)

def start_market_simulation():
    """Inicia thread de simulação de mercado"""
    global simulation_thread, simulation_running
    
    if not simulation_running:
        simulation_running = True
        simulation_thread = threading.Thread(target=market_simulation_loop)
        simulation_thread.daemon = True
        simulation_thread.start()

def stop_market_simulation():
    """Para a simulação de mercado"""
    global simulation_running
    simulation_running = False

def market_simulation_loop():
    """Loop principal da simulação de mercado"""
    global current_prices, socketio
    
    candlestick_data = {}  # Armazena dados de candlestick atuais
    last_candlestick_time = {}
    
    while simulation_running:
        try:
            current_time = datetime.utcnow()
            
            for symbol in current_prices.keys():
                # Simular movimento de preço
                old_price = current_prices[symbol]
                
                # Volatilidade baseada no tipo de ativo
                if 'USD' in symbol and len(symbol) == 6:  # Forex
                    volatility = 0.0005  # 0.05%
                elif symbol.startswith('BTC') or symbol.startswith('ETH'):  # Crypto
                    volatility = 0.01    # 1%
                elif symbol.startswith('XAU') or symbol.startswith('XAG'):  # Metais
                    volatility = 0.002   # 0.2%
                else:  # Ações
                    volatility = 0.003   # 0.3%
                
                # Movimento aleatório com tendência leve
                trend = random.uniform(-0.0001, 0.0001)
                movement = random.uniform(-volatility, volatility) + trend
                new_price = old_price * (1 + movement)
                
                # Garantir que o preço não seja negativo
                new_price = max(new_price, 0.01)
                current_prices[symbol] = new_price
                
                # Gerenciar dados de candlestick (1 minuto)
                minute_key = current_time.replace(second=0, microsecond=0)
                
                if symbol not in candlestick_data:
                    candlestick_data[symbol] = {
                        'timestamp': minute_key,
                        'open': old_price,
                        'high': new_price,
                        'low': new_price,
                        'close': new_price,
                        'volume': 0
                    }
                    last_candlestick_time[symbol] = minute_key
                
                # Se mudou o minuto, finalizar candlestick anterior e iniciar novo
                if minute_key != last_candlestick_time.get(symbol):
                    # Enviar candlestick completo
                    if socketio:
                        socketio.emit('candlestick_data', {
                            'symbol': symbol,
                            'data': candlestick_data[symbol],
                            'timestamp': current_time.isoformat()
                        }, room=f"market_data_{symbol}")
                    
                    # Iniciar novo candlestick
                    candlestick_data[symbol] = {
                        'timestamp': minute_key,
                        'open': new_price,
                        'high': new_price,
                        'low': new_price,
                        'close': new_price,
                        'volume': 0
                    }
                    last_candlestick_time[symbol] = minute_key
                else:
                    # Atualizar candlestick atual
                    candlestick_data[symbol]['high'] = max(candlestick_data[symbol]['high'], new_price)
                    candlestick_data[symbol]['low'] = min(candlestick_data[symbol]['low'], new_price)
                    candlestick_data[symbol]['close'] = new_price
                    candlestick_data[symbol]['volume'] += random.uniform(10, 1000)
                
                # Enviar dados de preço em tempo real
                if socketio:
                    price_data = {
                        'symbol': symbol,
                        'price': new_price,
                        'change': new_price - old_price,
                        'change_percent': ((new_price - old_price) / old_price) * 100,
                        'timestamp': current_time.isoformat(),
                        'direction': 'up' if new_price > old_price else 'down' if new_price < old_price else 'neutral'
                    }
                    
                    socketio.emit('price_update', price_data, room=f"market_data_{symbol}")
                    
                    # Enviar dados OHLC atualizados para o gráfico
                    ohlc_data = {
                        'symbol': symbol,
                        'timestamp': candlestick_data[symbol]['timestamp'].isoformat(),
                        'open': candlestick_data[symbol]['open'],
                        'high': candlestick_data[symbol]['high'],
                        'low': candlestick_data[symbol]['low'],
                        'close': candlestick_data[symbol]['close'],
                        'volume': candlestick_data[symbol]['volume']
                    }
                    
                    socketio.emit('ohlc_update', ohlc_data, room=f"market_data_{symbol}")
            
            # Aguardar antes da próxima atualização (100ms para alta frequência)
            time.sleep(0.1)
            
        except Exception as e:
            print(f"Erro na simulação de mercado: {e}")
            time.sleep(1)

def get_current_price(symbol):
    """Retorna o preço atual de um símbolo"""
    return current_prices.get(symbol, 100.0)

def manipulate_market_for_trade(symbol, direction, investment_amount):
    """Manipula o mercado baseado em uma operação"""
    global current_prices
    
    if symbol not in current_prices:
        return
    
    # Lógica de manipulação baseada no investimento
    manipulation_factor = min(investment_amount / 10000, 0.01)  # Máximo 1% de manipulação
    
    # Se o investimento for alto, manipular contra o trader (house edge)
    if investment_amount > 1000:
        manipulation_factor *= -1
    
    # Aplicar manipulação na direção oposta ao trade
    if direction == 'buy':
        # Se o trader comprou, empurrar preço para baixo
        current_prices[symbol] *= (1 - manipulation_factor)
    else:
        # Se o trader vendeu, empurrar preço para cima
        current_prices[symbol] *= (1 + manipulation_factor)

# Função para ser chamada quando um trade é criado
def on_trade_created(trade_data):
    """Callback chamado quando um trade é criado"""
    symbol = trade_data.get('symbol')
    direction = trade_data.get('direction')
    investment_amount = trade_data.get('investment_amount', 0)
    
    # Aplicar manipulação de mercado
    manipulate_market_for_trade(symbol, direction, investment_amount)
    
    # Emitir evento de novo trade para clientes conectados
    if socketio:
        socketio.emit('new_trade', {
            'symbol': symbol,
            'direction': direction,
            'amount': investment_amount,
            'timestamp': datetime.utcnow().isoformat()
        }, room=f"market_data_{symbol}")

# Função para ser chamada quando um trade expira
def on_trade_expired(trade_data):
    """Callback chamado quando um trade expira"""
    if socketio:
        socketio.emit('trade_expired', {
            'trade_id': trade_data.get('trade_id'),
            'result': trade_data.get('result'),
            'timestamp': datetime.utcnow().isoformat()
        })

