import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Flame, 
  Star,
  DollarSign,
  Euro,
  Bitcoin,
  Building2
} from 'lucide-react';

const AssetSelector = ({ 
  selectedAsset,
  onAssetSelect,
  assets = [],
  isLoading = false 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [filteredAssets, setFilteredAssets] = useState([]);
  
  // Categorias de ativos
  const categories = [
    { id: 'all', name: 'Todos', icon: Star },
    { id: 'forex', name: 'Forex', icon: DollarSign },
    { id: 'stock', name: 'Ações', icon: Building2 },
    { id: 'crypto', name: 'Crypto', icon: Bitcoin },
    { id: 'commodity', name: 'Commodities', icon: Euro }
  ];
  
  // Filtrar ativos baseado na busca e categoria
  useEffect(() => {
    let filtered = assets;
    
    // Filtrar por categoria
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(asset => asset.asset_type === selectedCategory);
    }
    
    // Filtrar por termo de busca
    if (searchTerm) {
      filtered = filtered.filter(asset => 
        asset.symbol.toLowerCase().includes(searchTerm.toLowerCase()) ||
        asset.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Ordenar por popularidade (volatility_level) e lucro
    filtered.sort((a, b) => {
      if (b.volatility_level !== a.volatility_level) {
        return b.volatility_level - a.volatility_level;
      }
      return b.profit_percentage - a.profit_percentage;
    });
    
    setFilteredAssets(filtered);
  }, [assets, searchTerm, selectedCategory]);
  
  const getAssetIcon = (assetType) => {
    switch (assetType) {
      case 'forex':
        return DollarSign;
      case 'stock':
        return Building2;
      case 'crypto':
        return Bitcoin;
      case 'commodity':
        return Euro;
      default:
        return Star;
    }
  };
  
  const getVolatilityColor = (level) => {
    if (level >= 4) return 'text-red-500';
    if (level >= 3) return 'text-orange-500';
    return 'text-green-500';
  };
  
  const getVolatilityText = (level) => {
    if (level >= 4) return 'Alta';
    if (level >= 3) return 'Média';
    return 'Baixa';
  };
  
  const renderVolatilityIndicator = (level) => {
    return (
      <div className="flex space-x-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <Flame
            key={i}
            className={`w-3 h-3 ${
              i <= level 
                ? getVolatilityColor(level)
                : 'text-gray-300'
            }`}
            fill="currentColor"
          />
        ))}
      </div>
    );
  };
  
  const AssetCard = ({ asset }) => {
    const IconComponent = getAssetIcon(asset.asset_type);
    const isSelected = selectedAsset?.id === asset.id;
    
    return (
      <Card 
        className={`cursor-pointer transition-all hover:shadow-md ${
          isSelected ? 'ring-2 ring-primary border-primary' : ''
        }`}
        onClick={() => onAssetSelect(asset)}
      >
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10">
                <IconComponent className="w-5 h-5 text-primary" />
              </div>
              
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-semibold">{asset.symbol}</h3>
                  {asset.asset_type === 'forex' && (
                    <Badge variant="outline" className="text-xs">OTC</Badge>
                  )}
                  {asset.volatility_level >= 4 && (
                    <Badge variant="destructive" className="text-xs">Novo</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate max-w-[150px]">
                  {asset.name}
                </p>
              </div>
            </div>
            
            <div className="text-right space-y-1">
              <div className="flex items-center space-x-2">
                <Badge 
                  variant="secondary" 
                  className="bg-green-100 text-green-800 font-bold"
                >
                  {asset.profit_percentage}%
                </Badge>
              </div>
              
              <div className="flex items-center space-x-1">
                {renderVolatilityIndicator(asset.volatility_level)}
              </div>
              
              <div className="flex items-center space-x-1">
                <TrendingUp className="w-3 h-3 text-green-500" />
                <TrendingDown className="w-3 h-3 text-red-500" />
                <TrendingUp className="w-3 h-3 text-green-500" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };
  
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Carregando Ativos...</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="w-16 h-6 bg-gray-200 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Star className="w-5 h-5" />
          <span>Ativos para Trading</span>
        </CardTitle>
        
        {/* Barra de Pesquisa */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar ativo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </CardHeader>
      
      <CardContent>
        {/* Abas de Categorias */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="mb-4">
          <TabsList className="grid w-full grid-cols-5">
            {categories.map((category) => {
              const IconComponent = category.icon;
              return (
                <TabsTrigger key={category.id} value={category.id} className="text-xs">
                  <IconComponent className="w-4 h-4 mr-1" />
                  {category.name}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
        
        {/* Lista de Ativos */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {filteredAssets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum ativo encontrado</p>
              {searchTerm && (
                <p className="text-sm">
                  Tente buscar por "{searchTerm}" em outras categorias
                </p>
              )}
            </div>
          ) : (
            filteredAssets.map((asset) => (
              <AssetCard key={asset.id} asset={asset} />
            ))
          )}
        </div>
        
        {/* Informações Adicionais */}
        <div className="mt-4 pt-4 border-t">
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{filteredAssets.length} ativos disponíveis</span>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <div className="flex space-x-1">
                  <Flame className="w-3 h-3 text-red-500" fill="currentColor" />
                  <Flame className="w-3 h-3 text-red-500" fill="currentColor" />
                  <Flame className="w-3 h-3 text-red-500" fill="currentColor" />
                </div>
                <span className="text-xs">Volatilidade</span>
              </div>
              <div className="flex items-center space-x-1">
                <Badge variant="secondary" className="text-xs">88%</Badge>
                <span className="text-xs">Lucro</span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AssetSelector;

