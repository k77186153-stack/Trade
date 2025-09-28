import os
import sys
# DON'T CHANGE THIS !!!
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, send_from_directory
from flask_cors import CORS
from src.models.user import db
from src.routes.user import user_bp
from src.routes.trading import trading_bp
from src.routes.websocket import init_websocket

app = Flask(__name__, static_folder=os.path.join(os.path.dirname(__file__), 'static'))
app.config['SECRET_KEY'] = 'asdf#FGSgvasgf$5$WGT'

# Habilitar CORS para todas as rotas
CORS(app, origins="*")

# Registrar blueprints
app.register_blueprint(user_bp, url_prefix='/api')
app.register_blueprint(trading_bp, url_prefix='/api')

# Configurar banco de dados
app.config['SQLALCHEMY_DATABASE_URI'] = f"sqlite:///{os.path.join(os.path.dirname(__file__), 'database', 'app.db')}"
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db.init_app(app)

# Inicializar WebSocket
socketio = init_websocket(app)

with app.app_context():
    db.create_all()
    
    # Criar dados iniciais se necessário
    from src.models.trading import Asset, SystemConfig, FinancialBox
    
    # Criar ativos padrão se não existirem
    if Asset.query.count() == 0:
        default_assets = [
            {'symbol': 'EURUSD', 'name': 'Euro/US Dollar', 'asset_type': 'forex', 'profit_percentage': 88.0, 'volatility_level': 3},
            {'symbol': 'GBPUSD', 'name': 'British Pound/US Dollar', 'asset_type': 'forex', 'profit_percentage': 87.0, 'volatility_level': 4},
            {'symbol': 'USDJPY', 'name': 'US Dollar/Japanese Yen', 'asset_type': 'forex', 'profit_percentage': 89.0, 'volatility_level': 3},
            {'symbol': 'AAPL', 'name': 'Apple Inc.', 'asset_type': 'stock', 'profit_percentage': 85.0, 'volatility_level': 4},
            {'symbol': 'MSFT', 'name': 'Microsoft Corporation', 'asset_type': 'stock', 'profit_percentage': 86.0, 'volatility_level': 3},
            {'symbol': 'GOOGL', 'name': 'Alphabet Inc.', 'asset_type': 'stock', 'profit_percentage': 84.0, 'volatility_level': 5},
            {'symbol': 'BTCUSD', 'name': 'Bitcoin/US Dollar', 'asset_type': 'crypto', 'profit_percentage': 82.0, 'volatility_level': 5},
            {'symbol': 'ETHUSD', 'name': 'Ethereum/US Dollar', 'asset_type': 'crypto', 'profit_percentage': 83.0, 'volatility_level': 5},
        ]
        
        for asset_data in default_assets:
            asset = Asset(**asset_data)
            db.session.add(asset)
        
        db.session.commit()
    
    # Criar configurações padrão se não existirem
    if SystemConfig.query.count() == 0:
        default_configs = [
            {'key': 'market_manipulation_enabled', 'value': 'true', 'description': 'Habilitar manipulação de mercado'},
            {'key': 'manipulation_intensity', 'value': '0.5', 'description': 'Intensidade da manipulação (0.0 a 1.0)'},
            {'key': 'max_daily_win_percentage', 'value': '70.0', 'description': 'Percentual máximo de vitórias diárias por usuário'},
            {'key': 'house_edge_percentage', 'value': '15.0', 'description': 'Vantagem da casa em percentual'},
        ]
        
        for config_data in default_configs:
            config = SystemConfig(**config_data)
            db.session.add(config)
        
        db.session.commit()
    
    # Criar caixas financeiras se não existirem
    if FinancialBox.query.count() == 0:
        financial_boxes = [
            {'box_type': 'user_payments', 'balance': 100000.0, 'description': 'Caixa para pagamento de usuários'},
            {'box_type': 'emergency_reserve', 'balance': 50000.0, 'description': 'Reserva de emergência'},
            {'box_type': 'owner_profit', 'balance': 0.0, 'description': 'Lucro do proprietário'},
        ]
        
        for box_data in financial_boxes:
            box = FinancialBox(**box_data)
            db.session.add(box)
        
        db.session.commit()

@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve(path):
    static_folder_path = app.static_folder
    if static_folder_path is None:
            return "Static folder not configured", 404

    if path != "" and os.path.exists(os.path.join(static_folder_path, path)):
        return send_from_directory(static_folder_path, path)
    else:
        index_path = os.path.join(static_folder_path, 'index.html')
        if os.path.exists(index_path):
            return send_from_directory(static_folder_path, 'index.html')
        else:
            return "index.html not found", 404


if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=5000, debug=True)

