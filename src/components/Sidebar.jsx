import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Menu,
  X,
  BarChart3,
  History,
  Settings,
  CreditCard,
  Wallet,
  HelpCircle,
  User,
  Star,
  LogOut,
  Bell,
  Shield,
  Crown,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const Sidebar = ({ 
  isOpen = true, 
  onToggle,
  activeSection = 'trading',
  onSectionChange,
  user = { name: 'Usuário', verified: false },
  notifications = 0
}) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  const menuItems = [
    {
      id: 'trading',
      name: 'Trading',
      icon: BarChart3,
      description: 'Painel de negociação'
    },
    {
      id: 'history',
      name: 'Histórico',
      icon: History,
      description: 'Histórico de operações'
    },
    {
      id: 'deposit',
      name: 'Depositar',
      icon: CreditCard,
      description: 'Adicionar fundos',
      highlight: true
    },
    {
      id: 'withdraw',
      name: 'Retirar',
      icon: Wallet,
      description: 'Sacar fundos'
    },
    {
      id: 'settings',
      name: 'Configurações',
      icon: Settings,
      description: 'Configurações da conta'
    },
    {
      id: 'support',
      name: 'Suporte',
      icon: HelpCircle,
      description: 'Central de ajuda'
    }
  ];
  
  const handleToggleCollapse = () => {
    setIsCollapsed(!isCollapsed);
  };
  
  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between">
          {!isCollapsed && (
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">Trading</span>
            </div>
          )}
          
          <Button
            variant="ghost"
            size="sm"
            onClick={handleToggleCollapse}
            className="ml-auto"
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>
      </div>
      
      {/* Perfil do Usuário */}
      <div className="p-4 border-b">
        <div className="flex items-center space-x-3">
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/70 rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-primary-foreground" />
            </div>
            {!user.verified && (
              <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center">
                <Shield className="w-2 h-2 text-white" />
              </div>
            )}
          </div>
          
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <p className="font-medium truncate">{user.name}</p>
                {!user.verified && (
                  <Badge variant="outline" className="text-xs">
                    Não verificado
                  </Badge>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {user.verified ? 'Conta verificada' : 'Preencha seus dados'}
              </p>
            </div>
          )}
        </div>
        
        {!isCollapsed && !user.verified && (
          <div className="mt-3">
            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-3">
                <div className="flex items-start space-x-2">
                  <Bell className="w-4 h-4 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="text-xs font-medium text-yellow-800">
                      Preencha os seus dados pessoais
                    </p>
                    <Button variant="link" className="h-auto p-0 text-xs text-yellow-700">
                      Completar agora
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
      
      {/* Programa VIP */}
      {!isCollapsed && (
        <div className="p-4 border-b">
          <Card className="bg-gradient-to-r from-purple-500 to-pink-500 text-white">
            <CardContent className="p-3">
              <div className="flex items-center space-x-2">
                <Crown className="w-5 h-5" />
                <div>
                  <p className="font-medium text-sm">Programa VIP</p>
                  <Badge variant="secondary" className="text-xs mt-1">
                    NOVO
                  </Badge>
                </div>
              </div>
              <Button variant="secondary" size="sm" className="w-full mt-2 text-xs">
                Saiba mais
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* Menu Principal */}
      <div className="flex-1 p-4">
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activeSection === item.id;
            
            return (
              <Button
                key={item.id}
                variant={isActive ? "default" : "ghost"}
                className={`w-full justify-start ${isCollapsed ? 'px-2' : 'px-3'} ${
                  item.highlight ? 'bg-green-50 hover:bg-green-100 text-green-700 border border-green-200' : ''
                }`}
                onClick={() => onSectionChange(item.id)}
                title={isCollapsed ? item.name : undefined}
              >
                <IconComponent className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'}`} />
                {!isCollapsed && (
                  <div className="flex-1 text-left">
                    <div className="flex items-center justify-between">
                      <span>{item.name}</span>
                      {item.id === 'support' && notifications > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {notifications}
                        </Badge>
                      )}
                    </div>
                    {item.description && (
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.description}
                      </p>
                    )}
                  </div>
                )}
              </Button>
            );
          })}
        </nav>
      </div>
      
      {/* Footer */}
      <div className="p-4 border-t">
        {!isCollapsed && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Avalie-nos</span>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
            </div>
            
            <Separator />
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>Powered by TradingPlatform</p>
              <p>App version 1.0.0</p>
            </div>
          </div>
        )}
        
        <Button
          variant="ghost"
          className={`w-full mt-3 ${isCollapsed ? 'px-2' : 'justify-start px-3'} text-red-600 hover:text-red-700 hover:bg-red-50`}
          title={isCollapsed ? 'Sair' : undefined}
        >
          <LogOut className={`w-5 h-5 ${isCollapsed ? '' : 'mr-3'}`} />
          {!isCollapsed && 'Sair'}
        </Button>
      </div>
    </div>
  );
  
  // Mobile overlay
  if (window.innerWidth < 768) {
    return (
      <>
        {/* Overlay */}
        {isOpen && (
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={onToggle}
          />
        )}
        
        {/* Sidebar */}
        <div className={`fixed left-0 top-0 h-full w-80 bg-background border-r z-50 transform transition-transform md:hidden ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-bold text-lg">Trading Platform</span>
            </div>
            <Button variant="ghost" size="sm" onClick={onToggle}>
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="h-[calc(100%-73px)]">
            <SidebarContent />
          </div>
        </div>
      </>
    );
  }
  
  // Desktop sidebar
  return (
    <div className={`hidden md:flex flex-col h-full bg-background border-r transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-80'
    }`}>
      <SidebarContent />
    </div>
  );
};

export default Sidebar;

