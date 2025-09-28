import React, { useEffect, useRef, useState, useCallback } from 'react';
import ApexCharts from 'apexcharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  ZoomIn, 
  ZoomOut, 
  Home, 
  Crosshair,
  Sun,
  Moon,
  Activity,
  Clock,
  BarChart3,
  LineChart,
  CandlestickChart,
  AreaChart
} from 'lucide-react';

const TradingChart = ({
  symbolName = 'EURUSD',
  exchange = 'FOREX',
  initialPrice = 1.1850,
  initialChartType = 'candlestick',
  theme = 'dark',
  maxDataPoints = 1000,
  updateInterval = 100,
  showPerformanceIndicators = false,
  onTradeMarkerAdded,
  onExpirationLineAdded,
  onDataUpdated,
  onConnectionStatusChanged
}) => {
  const chartContainer = useRef(null);
  const chart = useRef(null);
  const websocket = useRef(null);
  
  // Estado do componente
  const [candlestickData, setCandlestickData] = useState([]);
  const [lineData, setLineData] = useState([]);
  const [currentPrice, setCurrentPrice] = useState(initialPrice);
  const [priceChange, setPriceChange] = useState(0);
  const [priceChangePercent, setPriceChangePercent] = useState(0);
  const [priceDirection, setPriceDirection] = useState('neutral');
  const [marketStatus, setMarketStatus] = useState('open');
  const [lastUpdateTime, setLastUpdateTime] = useState(new Date().toLocaleTimeString());
  
  // Estado da conexão
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [connectionStatusText, setConnectionStatusText] = useState('Desconectado');
  const [isLoading, setIsLoading] = useState(true);
  
  // Performance
  const [fps, setFps] = useState(60);
  const [latency, setLatency] = useState(0);
  
  // Configurações da interface
  const [isDarkMode, setIsDarkMode] = useState(theme === 'dark');
  const [selectedChartType, setSelectedChartType] = useState(initialChartType);
  const [selectedTimeframe, setSelectedTimeframe] = useState(5000);
  const [crosshairEnabled, setCrosshairEnabled] = useState(true);
  
  // Dados de mercado
  const [volume, setVolume] = useState(125486.78);
  const [high24h, setHigh24h] = useState(1.1895);
  const [low24h, setLow24h] = useState(1.1801);
  
  // Timeframes disponíveis
  const timeframes = [
    { label: '1s', value: 1000 },
    { label: '5s', value: 5000 },
    { label: '15s', value: 15000 },
    { label: '30s', value: 30000 },
    { label: '1m', value: 60000 },
    { label: '5m', value: 300000 },
    { label: '15m', value: 900000 },
    { label: '1h', value: 3600000 }
  ];
  
  // Tipos de gráfico
  const chartTypes = [
    { 
      value: 'candlestick', 
      name: 'Candlestick', 
      icon: CandlestickChart,
      description: 'Gráfico de velas japonesas - padrão para análise técnica'
    },
    { 
      value: 'line', 
      name: 'Linha', 
      icon: LineChart,
      description: 'Gráfico de linha simples baseado no preço de fechamento'
    },
    { 
      value: 'area', 
      name: 'Área', 
      icon: AreaChart,
      description: 'Gráfico de área preenchida'
    },
    { 
      value: 'ohlc', 
      name: 'OHLC', 
      icon: BarChart3,
      description: 'Gráfico de barras OHLC tradicional'
    }
  ];
  
  // Configurações do gráfico
  const getChartConfig = useCallback(() => {
    const isDark = isDarkMode;
    
    const baseConfig = {
      chart: {
        height: 600,
        type: selectedChartType,
        background: isDark ? '#1a1a1a' : '#ffffff',
        foreColor: isDark ? '#ffffff' : '#373d3f',
        toolbar: {
          show: true,
          tools: {
            download: true,
            selection: true,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true
          }
        },
        zoom: {
          enabled: true,
          type: 'x',
          autoScaleYaxis: true
        },
        pan: {
          enabled: true,
          type: 'x'
        },
        animations: {
          enabled: true,
          easing: 'linear',
          speed: 50,
          dynamicAnimation: {
            enabled: true,
            speed: 50
          }
        }
      },
      
      title: {
        text: `${symbolName} • ${selectedChartType.toUpperCase()} • ${getCurrentTimeframeName()}`,
        align: 'left',
        style: {
          fontSize: '18px',
          fontWeight: '600',
          color: isDark ? '#ffffff' : '#263238'
        }
      },
      
      grid: {
        show: true,
        borderColor: isDark ? '#333333' : '#e0e0e0',
        strokeDashArray: 2
      },
      
      xaxis: {
        type: 'datetime',
        labels: {
          style: {
            colors: isDark ? '#b0b0b0' : '#666666'
          }
        }
      },
      
      yaxis: {
        opposite: true,
        labels: {
          style: {
            colors: isDark ? '#b0b0b0' : '#666666'
          },
          formatter: (value) => formatPrice(value)
        }
      },
      
      tooltip: {
        enabled: true,
        theme: isDark ? 'dark' : 'light'
      }
    };

    // Configurações específicas por tipo
    switch (selectedChartType) {
      case 'candlestick':
        return {
          ...baseConfig,
          series: [{ data: candlestickData }],
          plotOptions: {
            candlestick: {
              colors: {
                upward: '#26a69a',
                downward: '#ef5350'
              }
            }
          }
        };
        
      case 'line':
        return {
          ...baseConfig,
          series: [{ name: symbolName, data: lineData }],
          stroke: {
            curve: 'smooth',
            width: 2,
            colors: [isDark ? '#2196F3' : '#1976D2']
          }
        };
        
      case 'area':
        return {
          ...baseConfig,
          chart: { ...baseConfig.chart, type: 'area' },
          series: [{ name: symbolName, data: lineData }],
          stroke: {
            curve: 'smooth',
            width: 2
          },
          fill: {
            type: 'gradient',
            gradient: {
              shadeIntensity: 1,
              opacityFrom: 0.7,
              opacityTo: 0.1
            }
          },
          colors: [isDark ? '#26a69a' : '#4caf50']
        };
        
      default:
        return baseConfig;
    }
  }, [selectedChartType, isDarkMode, candlestickData, lineData, symbolName]);
  
  // Funções utilitárias
  const formatPrice = (price) => {
    return typeof price === 'number' ? price.toFixed(5) : '0.00000';
  };
  
  const formatChange = (change) => {
    const sign = change >= 0 ? '+' : '';
    return `${sign}${formatPrice(change)}`;
  };
  
  const formatPercent = (percent) => {
    const sign = percent >= 0 ? '+' : '';
    return `${sign}${percent.toFixed(2)}%`;
  };
  
  const formatVolume = (vol) => {
    if (vol >= 1000000) return `${(vol / 1000000).toFixed(1)}M`;
    if (vol >= 1000) return `${(vol / 1000).toFixed(1)}K`;
    return vol.toFixed(0);
  };
  
  const getCurrentTimeframeName = () => {
    const tf = timeframes.find(t => t.value === selectedTimeframe);
    return tf ? tf.label : '5s';
  };
  
  // Inicialização do gráfico
  const initializeChart = useCallback(async () => {
    if (!chartContainer.current) return;
    
    try {
      setIsLoading(true);
      
      const config = getChartConfig();
      chart.current = new ApexCharts(chartContainer.current, config);
      
      await chart.current.render();
      setIsLoading(false);
      
    } catch (error) {
      console.error('Erro ao inicializar gráfico:', error);
      setIsLoading(false);
    }
  }, [getChartConfig]);
  
  // Gerar dados iniciais
  const generateInitialData = useCallback(() => {
    const data = [];
    const lineDataArray = [];
    const now = Date.now();
    
    let currentPriceValue = initialPrice;
    
    for (let i = 100; i >= 0; i--) {
      const timestamp = now - (i * selectedTimeframe);
      
      const volatility = 0.001;
      const trend = (Math.random() - 0.5) * 0.0005;
      
      const open = currentPriceValue;
      const priceChangeValue = (Math.random() - 0.5) * currentPriceValue * volatility + (currentPriceValue * trend);
      const close = Math.max(0.01, open + priceChangeValue);
      
      const highLowRange = Math.abs(priceChangeValue) * (1 + Math.random());
      const high = Math.max(open, close) + (Math.random() * highLowRange);
      const low = Math.min(open, close) - (Math.random() * highLowRange);
      
      data.push({
        x: new Date(timestamp),
        y: [open, high, low, close]
      });
      
      lineDataArray.push({
        x: new Date(timestamp),
        y: close
      });
      
      currentPriceValue = close;
    }
    
    setCandlestickData(data);
    setLineData(lineDataArray);
    setCurrentPrice(currentPriceValue);
  }, [initialPrice, selectedTimeframe]);
  
  // Conectar WebSocket
  const connectWebSocket = useCallback(() => {
    try {
      setConnectionStatus('connecting');
      setConnectionStatusText('Conectando...');
      
      // Simular conexão WebSocket (em produção seria conectado ao backend real)
      setTimeout(() => {
        setConnectionStatus('connected');
        setConnectionStatusText('Conectado');
        startSimulation();
      }, 1000);
      
    } catch (error) {
      console.error('Erro na conexão WebSocket:', error);
      setConnectionStatus('error');
      setConnectionStatusText('Erro de conexão');
    }
  }, []);
  
  // Simulação de dados em tempo real
  const startSimulation = useCallback(() => {
    const interval = setInterval(() => {
      const direction = Math.random() > 0.5 ? 'up' : 'down';
      const change = Math.random() * 0.02;
      
      setCurrentPrice(prev => {
        const variation = prev * (change / 100);
        const newPrice = direction === 'up' ? prev + variation : prev - variation;
        
        setPriceChange(newPrice - prev);
        setPriceChangePercent(((newPrice - prev) / prev) * 100);
        setPriceDirection(newPrice > prev ? 'up' : newPrice < prev ? 'down' : 'neutral');
        
        return newPrice;
      });
      
      setLastUpdateTime(new Date().toLocaleTimeString());
      
      // Atualizar dados do gráfico
      const now = new Date();
      const newCandlestick = {
        x: now,
        y: [currentPrice, currentPrice * 1.001, currentPrice * 0.999, currentPrice]
      };
      
      setCandlestickData(prev => {
        const newData = [...prev, newCandlestick];
        return newData.slice(-maxDataPoints);
      });
      
      setLineData(prev => {
        const newData = [...prev, { x: now, y: currentPrice }];
        return newData.slice(-maxDataPoints);
      });
      
    }, updateInterval);
    
    return () => clearInterval(interval);
  }, [currentPrice, maxDataPoints, updateInterval]);
  
  // Handlers de eventos
  const handleChartTypeChange = (type) => {
    setSelectedChartType(type);
  };
  
  const handleTimeframeChange = (timeframe) => {
    setSelectedTimeframe(timeframe);
  };
  
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
  };
  
  const zoomIn = () => {
    if (chart.current) {
      chart.current.zoomX(
        new Date().getTime() - (selectedTimeframe * 50),
        new Date().getTime()
      );
    }
  };
  
  const zoomOut = () => {
    if (chart.current) {
      chart.current.resetSeries();
    }
  };
  
  const resetZoom = () => {
    if (chart.current) {
      chart.current.resetSeries();
    }
  };
  
  const toggleCrosshair = () => {
    setCrosshairEnabled(!crosshairEnabled);
  };
  
  // Métodos públicos para integração
  const addTradeMarker = useCallback((tradeData) => {
    if (chart.current) {
      chart.current.addPointAnnotation({
        x: new Date(tradeData.timestamp).getTime(),
        y: tradeData.price,
        marker: {
          size: 8,
          fillColor: tradeData.direction === 'buy' ? '#26a69a' : '#ef5350',
          strokeColor: '#fff',
          strokeWidth: 2
        },
        label: {
          text: tradeData.direction.toUpperCase(),
          style: {
            color: '#fff',
            background: tradeData.direction === 'buy' ? '#26a69a' : '#ef5350'
          }
        }
      });
    }
    
    if (onTradeMarkerAdded) {
      onTradeMarkerAdded(tradeData);
    }
  }, [onTradeMarkerAdded]);
  
  const addExpirationLine = useCallback((expirationData) => {
    if (chart.current) {
      chart.current.addXaxisAnnotation({
        x: new Date(expirationData.timestamp).getTime(),
        strokeDashArray: 5,
        borderColor: '#ff6b6b',
        label: {
          text: 'Expiração',
          style: {
            color: '#fff',
            background: '#ff6b6b'
          }
        }
      });
    }
    
    if (onExpirationLineAdded) {
      onExpirationLineAdded(expirationData);
    }
  }, [onExpirationLineAdded]);
  
  // Effects
  useEffect(() => {
    generateInitialData();
    connectWebSocket();
  }, [generateInitialData, connectWebSocket]);
  
  useEffect(() => {
    if (candlestickData.length > 0 || lineData.length > 0) {
      initializeChart();
    }
  }, [initializeChart, candlestickData, lineData]);
  
  useEffect(() => {
    if (chart.current) {
      chart.current.updateOptions(getChartConfig());
    }
  }, [getChartConfig]);
  
  // Cleanup
  useEffect(() => {
    return () => {
      if (chart.current) {
        chart.current.destroy();
      }
      if (websocket.current) {
        websocket.current.close();
      }
    };
  }, []);
  
  return (
    <div className={`trading-chart-container ${isDarkMode ? 'dark' : ''}`}>
      {/* Header do Gráfico */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <CardTitle className="text-2xl font-bold">{symbolName}</CardTitle>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <span>{exchange}</span>
                  <span>•</span>
                  <Badge variant={marketStatus === 'open' ? 'default' : 'secondary'}>
                    {marketStatus.toUpperCase()}
                  </Badge>
                </div>
              </div>
              
              <div className="text-right">
                <div className={`text-2xl font-bold ${
                  priceDirection === 'up' ? 'text-green-500' : 
                  priceDirection === 'down' ? 'text-red-500' : 
                  'text-foreground'
                }`}>
                  {formatPrice(currentPrice)}
                </div>
                <div className={`flex items-center text-sm ${
                  priceDirection === 'up' ? 'text-green-500' : 
                  priceDirection === 'down' ? 'text-red-500' : 
                  'text-muted-foreground'
                }`}>
                  {priceDirection === 'up' && <TrendingUp className="w-4 h-4 mr-1" />}
                  {priceDirection === 'down' && <TrendingDown className="w-4 h-4 mr-1" />}
                  {priceDirection === 'neutral' && <Minus className="w-4 h-4 mr-1" />}
                  <span>{formatChange(priceChange)}</span>
                  <span className="ml-1">({formatPercent(priceChangePercent)})</span>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${
                  connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' :
                  connectionStatus === 'connecting' ? 'bg-yellow-500' :
                  'bg-red-500'
                }`} />
                <span className="text-sm text-muted-foreground">{connectionStatusText}</span>
              </div>
              
              <Button variant="ghost" size="sm" onClick={toggleTheme}>
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>
      
      {/* Controles Avançados */}
      <Card className="mb-4">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-6">
            {/* Controles de Tipo de Gráfico */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span className="text-sm font-medium">Tipo de Gráfico</span>
              </div>
              <div className="flex space-x-2">
                {chartTypes.map((type) => {
                  const IconComponent = type.icon;
                  return (
                    <Button
                      key={type.value}
                      variant={selectedChartType === type.value ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleChartTypeChange(type.value)}
                      title={type.description}
                    >
                      <IconComponent className="w-4 h-4 mr-1" />
                      {type.name}
                    </Button>
                  );
                })}
              </div>
            </div>
            
            {/* Controles de Timeframe */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4" />
                <span className="text-sm font-medium">Período</span>
              </div>
              <div className="flex space-x-1">
                {timeframes.map((tf) => (
                  <Button
                    key={tf.value}
                    variant={selectedTimeframe === tf.value ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleTimeframeChange(tf.value)}
                  >
                    {tf.label}
                  </Button>
                ))}
              </div>
            </div>
            
            {/* Controles de Navegação */}
            <div className="flex flex-col space-y-2">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4" />
                <span className="text-sm font-medium">Navegação</span>
              </div>
              <div className="flex space-x-1">
                <Button variant="outline" size="sm" onClick={zoomIn} title="Zoom In">
                  <ZoomIn className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={zoomOut} title="Zoom Out">
                  <ZoomOut className="w-4 h-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={resetZoom} title="Reset Zoom">
                  <Home className="w-4 h-4" />
                </Button>
                <Button 
                  variant={crosshairEnabled ? "default" : "outline"} 
                  size="sm" 
                  onClick={toggleCrosshair} 
                  title="Crosshair"
                >
                  <Crosshair className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Container Principal do Gráfico */}
      <Card>
        <CardContent className="p-0">
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/80 z-10">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span>Carregando dados...</span>
                </div>
              </div>
            )}
            <div ref={chartContainer} className="w-full" />
          </div>
        </CardContent>
      </Card>
      
      {/* Indicadores de Performance */}
      {showPerformanceIndicators && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <div className="flex space-x-6 text-sm">
              <div className="flex items-center space-x-2">
                <span className="text-muted-foreground">FPS:</span>
                <span className={fps < 30 ? 'text-yellow-500' : 'text-green-500'}>{fps}</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-muted-foreground">Latência:</span>
                <span className={latency > 100 ? 'text-yellow-500' : 'text-green-500'}>{latency}ms</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-muted-foreground">Pontos:</span>
                <span>{candlestickData.length}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Rodapé com Informações */}
      <Card className="mt-4">
        <CardContent className="p-4">
          <div className="flex justify-between text-sm">
            <div className="flex space-x-6">
              <div>
                <span className="text-muted-foreground">Volume: </span>
                <span>{formatVolume(volume)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Máx 24h: </span>
                <span className="text-green-500">{formatPrice(high24h)}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Mín 24h: </span>
                <span className="text-red-500">{formatPrice(low24h)}</span>
              </div>
            </div>
            <div>
              <span className="text-muted-foreground">Última atualização: </span>
              <span>{lastUpdateTime}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default TradingChart;

