import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import TradingChart from './components/TradingChart';
import TradingPanel from './components/TradingPanel';
import AssetSelector from './components/AssetSelector';
import Sidebar from './components/Sidebar';
import { 
  Menu, 
  DollarSign, 
  Plus,
  Bell,
  User,
  Settings
} from 'lucide-react';
import './App.css';

function App() {
  // Estado da aplicação
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('trading');
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [accountBalance, setAccountBalance] = useState(10000);
  const [accountType, setAccountType] = useState('practice');
  const [isConnected, setIsConnected] = useState(false);
  const [currentPrice, setCurrentPrice] = useState(1.1850);
  
  // Dados simulados dos ativos
  const [assets] = useState([
    {
      id: 1,
      symbol: 'EURUSD',
      name: 'Euro/US Dollar',
      asset_type: 'forex',
      profit_percentage: 88.0,
      volatility_level: 3,
      is_active: true
    },
    {
      id: 2,
      symbol: 'GBPUSD',
      name: 'British Pound/US Dollar',
      asset_type: 'forex',
      profit_percentage: 87.0,
      volatility_level: 4,
      is_active: true
    },
    {
      id: 3,
      symbol: 'USDJPY',
      name: 'US Dollar/Japanese Yen',
      asset_type: 'forex',
      profit_percentage: 89.0,
      volatility_level: 3,
      is_active: true
    },
    {
      id: 4,
      symbol: 'AAPL',
      name: 'Apple Inc.',
      asset_type: 'stock',
      profit_percentage: 85.0,
      volatility_level: 4,
      is_active: true
    },
    {
      id: 5,
      symbol: 'MSFT',
      name: 'Microsoft Corporation',
      asset_type: 'stock',
      profit_percentage: 86.0,
      volatility_level: 3,
      is_active: true
    },
    {
      id: 6,
      symbol: 'GOOGL',
      name: 'Alphabet Inc.',
      asset_type: 'stock',
      profit_percentage: 84.0,
      volatility_level: 5,
      is_active: true
    },
    {
      id: 7,
      symbol: 'BTCUSD',
      name: 'Bitcoin/US Dollar',
      asset_type: 'crypto',
      profit_percentage: 82.0,
      volatility_level: 5,
      is_active: true
    },
    {
      id: 8,
      symbol: 'ETHUSD',
      name: 'Ethereum/US Dollar',
      asset_type: 'crypto',
      profit_percentage: 83.0,
      volatility_level: 5,
      is_active: true
    }
  ]);
  
  // Usuário simulado
  const [user] = useState({
    name: 'Trader Demo',
    verified: false
  });
  
  // Inicializar com primeiro ativo
  useEffect(() => {
    if (assets.length > 0 && !selectedAsset) {
      setSelectedAsset(assets[0]);
    }
  }, [assets, selectedAsset]);
  
  // Simular conexão
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsConnected(true);
    }, 2000);
    
    return () => clearTimeout(timer);
  }, []);
  
  // Handlers
  const handleAssetSelect = (asset) => {
    setSelectedAsset(asset);
    // Simular mudança de preço baseada no ativo
    const basePrices = {
      'EURUSD': 1.1850,
      'GBPUSD': 1.2650,
      'USDJPY': 110.50,
      'AAPL': 150.00,
      'MSFT': 300.00,
      'GOOGL': 2500.00,
      'BTCUSD': 45000.00,
      'ETHUSD': 3000.00
    };
    setCurrentPrice(basePrices[asset.symbol] || 100.0);
  };
  
  const handleTrade = async (tradeData) => {
    console.log('Executando trade:', tradeData);
    
    // Simular processamento
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Simular resultado (70% de chance de sucesso)
    const success = Math.random() > 0.3;
    
    if (success) {
      setAccountBalance(prev => prev + tradeData.expectedProfit);
      return {
        success: true,
        message: `Operação ${tradeData.direction.toUpperCase()} executada com sucesso!`
      };
    } else {
      setAccountBalance(prev => prev - tradeData.amount);
      return {
        success: false,
        message: 'Operação não foi bem-sucedida desta vez.'
      };
    }
  };
  
  const handleSectionChange = (section) => {
    setActiveSection(section);
    if (window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  };
  
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };
  
  const renderContent = () => {
    switch (activeSection) {
      case 'trading':
        return (
          <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 h-full">
            {/* Seletor de Ativos - Mobile: full width, Desktop: 1 coluna */}
            <div className="xl:col-span-1 order-1 xl:order-1">
              <AssetSelector
                selectedAsset={selectedAsset}
                onAssetSelect={handleAssetSelect}
                assets={assets}
                isLoading={false}
              />
            </div>
            
            {/* Gráfico - Mobile: full width, Desktop: 2 colunas */}
            <div className="xl:col-span-2 order-3 xl:order-2">
              {selectedAsset && (
                <TradingChart
                  symbolName={selectedAsset.symbol}
                  exchange="FOREX"
                  initialPrice={currentPrice}
                  theme="dark"
                  showPerformanceIndicators={true}
                />
              )}
            </div>
            
            {/* Painel de Trading - Mobile: full width, Desktop: 1 coluna */}
            <div className="xl:col-span-1 order-2 xl:order-3">
              {selectedAsset && (
                <TradingPanel
                  currentPrice={currentPrice}
                  symbol={selectedAsset.symbol}
                  profitPercentage={selectedAsset.profit_percentage}
                  accountBalance={accountBalance}
                  accountType={accountType}
                  onTrade={handleTrade}
                  isConnected={isConnected}
                />
              )}
            </div>
          </div>
        );
        
      case 'history':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Histórico de Operações</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Histórico de operações será implementado em breve.
              </p>
            </CardContent>
          </Card>
        );
        
      case 'deposit':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Depositar Fundos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Funcionalidade de depósito será implementada em breve.
              </p>
            </CardContent>
          </Card>
        );
        
      case 'withdraw':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Retirar Fundos</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Funcionalidade de retirada será implementada em breve.
              </p>
            </CardContent>
          </Card>
        );
        
      case 'settings':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Configurações</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Configurações da conta serão implementadas em breve.
              </p>
            </CardContent>
          </Card>
        );
        
      case 'support':
        return (
          <Card>
            <CardHeader>
              <CardTitle>Suporte</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Central de ajuda será implementada em breve.
              </p>
            </CardContent>
          </Card>
        );
        
      default:
        return null;
    }
  };
  
  return (
    <div className="h-screen flex bg-background dark">
      {/* Sidebar */}
      <Sidebar
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        user={user}
        notifications={0}
      />
      
      {/* Conteúdo Principal */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="bg-background border-b px-4 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Menu Mobile */}
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </Button>
            
            {/* Informações do Ativo Selecionado */}
            {selectedAsset && (
              <div className="flex items-center space-x-3">
                <div>
                  <h1 className="text-xl font-bold">{selectedAsset.symbol}</h1>
                  <p className="text-sm text-muted-foreground">
                    {selectedAsset.name}
                  </p>
                </div>
                <Badge variant="secondary">
                  {selectedAsset.profit_percentage}%
                </Badge>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-4">
            {/* Saldo da Conta */}
            <div className="hidden sm:flex items-center space-x-2">
              <DollarSign className="w-5 h-5 text-muted-foreground" />
              <div className="text-right">
                <p className="text-sm text-muted-foreground">
                  Conta {accountType === 'practice' ? 'de Prática' : 'Real'}
                </p>
                <p className="font-bold">{formatCurrency(accountBalance)}</p>
              </div>
            </div>
            
            {/* Botão Depositar */}
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              DEPOSITAR
            </Button>
            
            {/* Ícones de Ação */}
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm">
                <Bell className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm">
                <Settings className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="sm">
                <User className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </header>
        
        {/* Conteúdo */}
        <main className="flex-1 p-4 overflow-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default App;
