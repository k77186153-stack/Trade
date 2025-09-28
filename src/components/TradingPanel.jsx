import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  DollarSign, 
  Target,
  AlertCircle,
  CheckCircle,
  Timer
} from 'lucide-react';

const TradingPanel = ({
  currentPrice = 1.1850,
  symbol = 'EURUSD',
  profitPercentage = 88,
  accountBalance = 10000,
  accountType = 'practice',
  onTrade,
  isConnected = false
}) => {
  const [investmentAmount, setInvestmentAmount] = useState(100);
  const [selectedExpiration, setSelectedExpiration] = useState(1);
  const [expectedProfit, setExpectedProfit] = useState(0);
  const [isTrading, setIsTrading] = useState(false);
  const [lastTradeResult, setLastTradeResult] = useState(null);
  
  // Opções de investimento rápido
  const quickAmounts = [10, 25, 50, 100, 250, 500, 1000];
  
  // Opções de expiração (em minutos)
  const expirationOptions = [
    { value: 1, label: '1 minuto', seconds: 60 },
    { value: 5, label: '5 minutos', seconds: 300 },
    { value: 15, label: '15 minutos', seconds: 900 },
    { value: 30, label: '30 minutos', seconds: 1800 },
    { value: 60, label: '1 hora', seconds: 3600 }
  ];
  
  // Calcular lucro esperado
  useEffect(() => {
    const profit = investmentAmount * (profitPercentage / 100);
    setExpectedProfit(profit);
  }, [investmentAmount, profitPercentage]);
  
  // Executar trade
  const executeTrade = async (direction) => {
    if (isTrading || !isConnected) return;
    
    if (investmentAmount > accountBalance) {
      alert('Saldo insuficiente para esta operação');
      return;
    }
    
    if (investmentAmount < 1) {
      alert('Valor mínimo de investimento é $1');
      return;
    }
    
    setIsTrading(true);
    
    try {
      const tradeData = {
        direction,
        amount: investmentAmount,
        symbol,
        currentPrice,
        expiration: selectedExpiration,
        expectedProfit,
        timestamp: new Date().toISOString()
      };
      
      if (onTrade) {
        const result = await onTrade(tradeData);
        setLastTradeResult(result);
      }
      
      // Simular tempo de processamento
      setTimeout(() => {
        setIsTrading(false);
      }, 1000);
      
    } catch (error) {
      console.error('Erro ao executar trade:', error);
      setIsTrading(false);
    }
  };
  
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };
  
  const formatPrice = (price) => {
    return price.toFixed(5);
  };
  
  const getExpirationTime = () => {
    const option = expirationOptions.find(opt => opt.value === selectedExpiration);
    const now = new Date();
    const expirationTime = new Date(now.getTime() + (option.seconds * 1000));
    return expirationTime.toLocaleTimeString();
  };
  
  return (
    <div className="space-y-4">
      {/* Informações da Conta */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Conta {accountType === 'practice' ? 'de Prática' : 'Real'}</CardTitle>
            <Badge variant={accountType === 'practice' ? 'secondary' : 'default'}>
              {accountType === 'practice' ? 'PRÁTICA' : 'REAL'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Saldo Disponível:</span>
              <span className="font-bold text-lg">{formatCurrency(accountBalance)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Status:</span>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-sm">{isConnected ? 'Conectado' : 'Desconectado'}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Informações do Ativo */}
      <Card>
        <CardContent className="p-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-medium">{symbol}</span>
              <span className="text-2xl font-bold">{formatPrice(currentPrice)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Lucro:</span>
              <Badge variant="secondary">{profitPercentage}%</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Expiração:</span>
              <div className="flex items-center space-x-1">
                <Timer className="w-4 h-4" />
                <span className="text-sm">{getExpirationTime()}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Controles de Investimento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <DollarSign className="w-5 h-5" />
            <span>Investimento</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Valor de Investimento */}
          <div className="space-y-2">
            <Label htmlFor="investment">Valor do Investimento</Label>
            <Input
              id="investment"
              type="number"
              value={investmentAmount}
              onChange={(e) => setInvestmentAmount(Number(e.target.value))}
              min="1"
              max={accountBalance}
              step="1"
            />
          </div>
          
          {/* Botões de Valor Rápido */}
          <div className="grid grid-cols-4 gap-2">
            {quickAmounts.map((amount) => (
              <Button
                key={amount}
                variant={investmentAmount === amount ? "default" : "outline"}
                size="sm"
                onClick={() => setInvestmentAmount(amount)}
                disabled={amount > accountBalance}
              >
                ${amount}
              </Button>
            ))}
          </div>
          
          {/* Tempo de Expiração */}
          <div className="space-y-2">
            <Label>Tempo de Expiração</Label>
            <div className="grid grid-cols-2 gap-2">
              {expirationOptions.map((option) => (
                <Button
                  key={option.value}
                  variant={selectedExpiration === option.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSelectedExpiration(option.value)}
                >
                  <Clock className="w-4 h-4 mr-1" />
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
          
          <Separator />
          
          {/* Informações do Trade */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Investimento:</span>
              <span className="font-medium">{formatCurrency(investmentAmount)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Lucro Esperado:</span>
              <span className="font-medium text-green-600">{formatCurrency(expectedProfit)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Retorno Total:</span>
              <span className="font-bold">{formatCurrency(investmentAmount + expectedProfit)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Botões de Trading */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          size="lg"
          className="h-16 bg-green-600 hover:bg-green-700 text-white font-bold"
          onClick={() => executeTrade('buy')}
          disabled={isTrading || !isConnected || investmentAmount > accountBalance}
        >
          <div className="flex flex-col items-center">
            <TrendingUp className="w-6 h-6 mb-1" />
            <span>COMPRAR</span>
          </div>
        </Button>
        
        <Button
          size="lg"
          className="h-16 bg-red-600 hover:bg-red-700 text-white font-bold"
          onClick={() => executeTrade('sell')}
          disabled={isTrading || !isConnected || investmentAmount > accountBalance}
        >
          <div className="flex flex-col items-center">
            <TrendingDown className="w-6 h-6 mb-1" />
            <span>VENDER</span>
          </div>
        </Button>
      </div>
      
      {/* Status do Trade */}
      {isTrading && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-blue-800">Processando operação...</span>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Resultado do Último Trade */}
      {lastTradeResult && (
        <Card className={`border-2 ${
          lastTradeResult.success 
            ? 'border-green-200 bg-green-50' 
            : 'border-red-200 bg-red-50'
        }`}>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              {lastTradeResult.success ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <div>
                <p className={`font-medium ${
                  lastTradeResult.success ? 'text-green-800' : 'text-red-800'
                }`}>
                  {lastTradeResult.success ? 'Operação Executada!' : 'Erro na Operação'}
                </p>
                <p className={`text-sm ${
                  lastTradeResult.success ? 'text-green-600' : 'text-red-600'
                }`}>
                  {lastTradeResult.message}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Avisos */}
      {!isConnected && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-yellow-600" />
              <span className="text-yellow-800 text-sm">
                Aguardando conexão com o servidor...
              </span>
            </div>
          </CardContent>
        </Card>
      )}
      
      {investmentAmount > accountBalance && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-800 text-sm">
                Saldo insuficiente para esta operação
              </span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TradingPanel;

