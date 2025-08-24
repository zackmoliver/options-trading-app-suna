'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Settings, 
  Plus, 
  Play, 
  Pause, 
  Edit, 
  Trash2,
  Clock,
  Target,
  AlertTriangle,
  Activity,
  Zap,
  Bot,
  TrendingUp,
  Bell,
  BarChart3
} from 'lucide-react';

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  type: 'alert' | 'trade' | 'analysis';
  status: 'active' | 'paused' | 'stopped';
  trigger: {
    type: 'price' | 'iv' | 'time' | 'technical';
    condition: string;
    value: number;
    symbol?: string;
  };
  action: {
    type: 'notify' | 'execute_trade' | 'run_analysis';
    parameters: Record<string, any>;
  };
  lastTriggered?: string;
  triggerCount: number;
  createdAt: string;
}

const mockRules: AutomationRule[] = [
  {
    id: '1',
    name: 'AAPL High IV Alert',
    description: 'Alert when AAPL implied volatility exceeds 35%',
    type: 'alert',
    status: 'active',
    trigger: {
      type: 'iv',
      condition: 'greater_than',
      value: 35,
      symbol: 'AAPL'
    },
    action: {
      type: 'notify',
      parameters: {
        message: 'AAPL IV is above 35% - Consider selling premium',
        channels: ['email', 'push']
      }
    },
    lastTriggered: '2024-08-20T14:30:00Z',
    triggerCount: 12,
    createdAt: '2024-07-15T10:00:00Z'
  },
  {
    id: '2',
    name: 'SPY Support Break',
    description: 'Alert when SPY breaks below key support level',
    type: 'alert',
    status: 'active',
    trigger: {
      type: 'price',
      condition: 'less_than',
      value: 520,
      symbol: 'SPY'
    },
    action: {
      type: 'notify',
      parameters: {
        message: 'SPY broke below support at $520',
        channels: ['push', 'sms']
      }
    },
    triggerCount: 3,
    createdAt: '2024-08-01T09:15:00Z'
  },
  {
    id: '3',
    name: 'Weekly Portfolio Analysis',
    description: 'Run comprehensive portfolio analysis every Monday',
    type: 'analysis',
    status: 'active',
    trigger: {
      type: 'time',
      condition: 'weekly',
      value: 1 // Monday
    },
    action: {
      type: 'run_analysis',
      parameters: {
        analysisType: 'portfolio_review',
        generateReport: true,
        emailReport: true
      }
    },
    lastTriggered: '2024-08-19T09:00:00Z',
    triggerCount: 8,
    createdAt: '2024-06-01T12:00:00Z'
  }
];

export default function Automation() {
  const [rules, setRules] = useState<AutomationRule[]>(mockRules);
  const [selectedRule, setSelectedRule] = useState<AutomationRule | null>(null);
  const [isCreatingRule, setIsCreatingRule] = useState(false);
  const [activeTab, setActiveTab] = useState('rules');

  const [newRule, setNewRule] = useState<Partial<AutomationRule>>({
    name: '',
    description: '',
    type: 'alert',
    status: 'active',
    trigger: {
      type: 'price',
      condition: 'greater_than',
      value: 0,
      symbol: ''
    },
    action: {
      type: 'notify',
      parameters: {}
    }
  });

  const toggleRuleStatus = (ruleId: string) => {
    setRules(prev => prev.map(rule => 
      rule.id === ruleId 
        ? { ...rule, status: rule.status === 'active' ? 'paused' : 'active' }
        : rule
    ));
  };

  const deleteRule = (ruleId: string) => {
    setRules(prev => prev.filter(rule => rule.id !== ruleId));
  };

  const createRule = () => {
    if (newRule.name && newRule.trigger && newRule.action) {
      const rule: AutomationRule = {
        id: Date.now().toString(),
        name: newRule.name,
        description: newRule.description || '',
        type: newRule.type || 'alert',
        status: 'active',
        trigger: newRule.trigger as AutomationRule['trigger'],
        action: newRule.action as AutomationRule['action'],
        triggerCount: 0,
        createdAt: new Date().toISOString()
      };
      
      setRules(prev => [rule, ...prev]);
      setNewRule({
        name: '',
        description: '',
        type: 'alert',
        status: 'active',
        trigger: {
          type: 'price',
          condition: 'greater_than',
          value: 0,
          symbol: ''
        },
        action: {
          type: 'notify',
          parameters: {}
        }
      });
      setIsCreatingRule(false);
    }
  };

  const activeRules = rules.filter(rule => rule.status === 'active').length;
  const totalTriggers = rules.reduce((sum, rule) => sum + rule.triggerCount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Automation</h1>
          <p className="text-muted-foreground">Set up automated alerts, trades, and analysis</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-primary border-primary">
            <Bot className="w-3 h-3 mr-1" />
            {activeRules} Active Rules
          </Badge>
          <Dialog open={isCreatingRule} onOpenChange={setIsCreatingRule}>
            <DialogTrigger asChild>
              <Button className="trading-button-primary gap-2">
                <Plus className="w-4 h-4" />
                Create Rule
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Automation Rule</DialogTitle>
                <DialogDescription>
                  Set up automated alerts, trades, or analysis based on market conditions
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ruleName">Rule Name</Label>
                    <Input
                      id="ruleName"
                      value={newRule.name}
                      onChange={(e) => setNewRule(prev => ({...prev, name: e.target.value}))}
                      className="trading-input"
                      placeholder="My Automation Rule"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="ruleType">Rule Type</Label>
                    <Select value={newRule.type} onValueChange={(value: 'alert' | 'trade' | 'analysis') => setNewRule(prev => ({...prev, type: value}))}>
                      <SelectTrigger className="trading-input">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="alert">Alert</SelectItem>
                        <SelectItem value="trade">Trade Execution</SelectItem>
                        <SelectItem value="analysis">Analysis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newRule.description}
                    onChange={(e) => setNewRule(prev => ({...prev, description: e.target.value}))}
                    className="trading-input"
                    placeholder="Describe what this rule does..."
                  />
                </div>

                <div className="space-y-4 p-4 border border-border rounded-lg">
                  <h4 className="font-medium text-foreground">Trigger Conditions</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Trigger Type</Label>
                      <Select 
                        value={newRule.trigger?.type} 
                        onValueChange={(value: 'price' | 'iv' | 'time' | 'technical') => 
                          setNewRule(prev => ({
                            ...prev, 
                            trigger: { ...prev.trigger!, type: value }
                          }))
                        }
                      >
                        <SelectTrigger className="trading-input">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="price">Price</SelectItem>
                          <SelectItem value="iv">Implied Volatility</SelectItem>
                          <SelectItem value="time">Time-based</SelectItem>
                          <SelectItem value="technical">Technical Indicator</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Condition</Label>
                      <Select 
                        value={newRule.trigger?.condition} 
                        onValueChange={(value) => 
                          setNewRule(prev => ({
                            ...prev, 
                            trigger: { ...prev.trigger!, condition: value }
                          }))
                        }
                      >
                        <SelectTrigger className="trading-input">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="greater_than">Greater Than</SelectItem>
                          <SelectItem value="less_than">Less Than</SelectItem>
                          <SelectItem value="equals">Equals</SelectItem>
                          <SelectItem value="crosses_above">Crosses Above</SelectItem>
                          <SelectItem value="crosses_below">Crosses Below</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {newRule.trigger?.type !== 'time' && (
                      <div className="space-y-2">
                        <Label>Symbol</Label>
                        <Input
                          value={newRule.trigger?.symbol || ''}
                          onChange={(e) => 
                            setNewRule(prev => ({
                              ...prev, 
                              trigger: { ...prev.trigger!, symbol: e.target.value.toUpperCase() }
                            }))
                          }
                          className="trading-input"
                          placeholder="AAPL"
                        />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Value</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={newRule.trigger?.value || 0}
                        onChange={(e) => 
                          setNewRule(prev => ({
                            ...prev, 
                            trigger: { ...prev.trigger!, value: parseFloat(e.target.value) }
                          }))
                        }
                        className="trading-input"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 p-4 border border-border rounded-lg">
                  <h4 className="font-medium text-foreground">Action</h4>
                  <div className="space-y-2">
                    <Label>Action Type</Label>
                    <Select 
                      value={newRule.action?.type} 
                      onValueChange={(value: 'notify' | 'execute_trade' | 'run_analysis') => 
                        setNewRule(prev => ({
                          ...prev, 
                          action: { ...prev.action!, type: value }
                        }))
                      }
                    >
                      <SelectTrigger className="trading-input">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="notify">Send Notification</SelectItem>
                        <SelectItem value="execute_trade">Execute Trade</SelectItem>
                        <SelectItem value="run_analysis">Run Analysis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end gap-2 pt-4">
                <Button variant="outline" onClick={() => setIsCreatingRule(false)}>
                  Cancel
                </Button>
                <Button onClick={createRule} className="trading-button-primary">
                  Create Rule
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-sm text-muted-foreground">Active Rules</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {activeRules}
            </div>
            <div className="text-xs text-muted-foreground">
              of {rules.length} total rules
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-400" />
              <span className="text-sm text-muted-foreground">Total Triggers</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {totalTriggers}
            </div>
            <div className="text-xs text-muted-foreground">
              All time triggers
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-muted-foreground">Alerts</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {rules.filter(r => r.type === 'alert').length}
            </div>
            <div className="text-xs text-muted-foreground">
              Alert rules configured
            </div>
          </CardContent>
        </Card>

        <Card className="trading-card">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-sm text-muted-foreground">Trade Rules</span>
            </div>
            <div className="text-2xl font-bold text-foreground">
              {rules.filter(r => r.type === 'trade').length}
            </div>
            <div className="text-xs text-muted-foreground">
              Automated trading rules
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rules">Automation Rules</TabsTrigger>
          <TabsTrigger value="history">Trigger History</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4">
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Active Automation Rules</CardTitle>
              <CardDescription>Manage your automated trading rules and alerts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {rules.map((rule) => (
                  <div key={rule.id} className="p-4 rounded-lg bg-secondary/30 border border-border">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                          {rule.type === 'alert' && <Bell className="w-4 h-4 text-blue-400" />}
                          {rule.type === 'trade' && <TrendingUp className="w-4 h-4 text-green-400" />}
                          {rule.type === 'analysis' && <BarChart3 className="w-4 h-4 text-purple-400" />}
                          <div>
                            <div className="font-medium text-foreground">{rule.name}</div>
                            <div className="text-sm text-muted-foreground">{rule.description}</div>
                          </div>
                        </div>
                        <Badge variant={rule.status === 'active' ? 'default' : 'secondary'}>
                          {rule.status}
                        </Badge>
                        <Badge variant="outline">
                          {rule.type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-sm text-muted-foreground">
                          Triggered {rule.triggerCount} times
                        </div>
                        <Switch
                          checked={rule.status === 'active'}
                          onCheckedChange={() => toggleRuleStatus(rule.id)}
                        />
                        <Button variant="ghost" size="sm" onClick={() => setSelectedRule(rule)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => deleteRule(rule.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-2 text-sm text-muted-foreground">
                      <span className="font-medium">Trigger:</span> {rule.trigger.symbol} {rule.trigger.condition.replace('_', ' ')} {rule.trigger.value}
                      {rule.lastTriggered && (
                        <span className="ml-4">
                          <span className="font-medium">Last triggered:</span> {new Date(rule.lastTriggered).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-4">
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Trigger History</CardTitle>
              <CardDescription>Recent automation rule triggers and their outcomes</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Bell className="w-4 h-4 text-blue-400" />
                      <div>
                        <div className="font-medium text-foreground">AAPL High IV Alert</div>
                        <div className="text-sm text-muted-foreground">Triggered at 2:30 PM - IV reached 37.2%</div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Aug 20, 2024
                    </div>
                  </div>
                </div>
                
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <BarChart3 className="w-4 h-4 text-purple-400" />
                      <div>
                        <div className="font-medium text-foreground">Weekly Portfolio Analysis</div>
                        <div className="text-sm text-muted-foreground">Analysis completed - Report generated and emailed</div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Aug 19, 2024
                    </div>
                  </div>
                </div>
                
                <div className="p-3 rounded-lg bg-secondary/30 border border-border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Bell className="w-4 h-4 text-blue-400" />
                      <div>
                        <div className="font-medium text-foreground">SPY Support Break</div>
                        <div className="text-sm text-muted-foreground">Price dropped to $518.45 - Alert sent</div>
                      </div>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Aug 18, 2024
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card className="trading-card">
            <CardHeader>
              <CardTitle className="text-foreground">Automation Settings</CardTitle>
              <CardDescription>Configure global automation preferences</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">Enable Automation</div>
                  <div className="text-sm text-muted-foreground">Master switch for all automation rules</div>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">Email Notifications</div>
                  <div className="text-sm text-muted-foreground">Receive alerts via email</div>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">Push Notifications</div>
                  <div className="text-sm text-muted-foreground">Receive push notifications</div>
                </div>
                <Switch defaultChecked />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-foreground">SMS Alerts</div>
                  <div className="text-sm text-muted-foreground">Receive critical alerts via SMS</div>
                </div>
                <Switch />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="maxTriggers">Max Triggers Per Day</Label>
                <Input
                  id="maxTriggers"
                  type="number"
                  defaultValue="50"
                  className="trading-input w-32"
                />
                <div className="text-sm text-muted-foreground">
                  Limit the number of triggers per day to prevent spam
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="quietHours">Quiet Hours</Label>
                <div className="flex gap-2">
                  <Input
                    type="time"
                    defaultValue="22:00"
                    className="trading-input w-32"
                  />
                  <span className="text-muted-foreground">to</span>
                  <Input
                    type="time"
                    defaultValue="08:00"
                    className="trading-input w-32"
                  />
                </div>
                <div className="text-sm text-muted-foreground">
                  No notifications during these hours (except critical alerts)
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}