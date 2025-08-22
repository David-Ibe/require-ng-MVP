import React, { useState } from 'react';
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { 
  Search, 
  Filter, 
  Download, 
  Eye, 
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Copy,
  Share2
} from "lucide-react";

interface Transaction {
  id: string;
  type: 'send' | 'receive' | 'sell_crypto';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'failed';
  amount: number;
  currency: string;
  recipientAmount?: number;
  recipientCurrency?: string;
  fee: number;
  recipientName?: string;
  createdAt: Date;
  trackingNumber?: string;
}

const TransactionDashboard = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  const transactions: Transaction[] = [
    {
      id: "TXN-2024-001",
      type: "send",
      status: "completed",
      amount: 50000,
      currency: "NGN",
      recipientAmount: 65.20,
      recipientCurrency: "USD",
      fee: 750,
      recipientName: "John Doe",
      createdAt: new Date('2024-01-15T10:30:00'),
      trackingNumber: "WR123456789"
    },
    {
      id: "TXN-2024-002",
      type: "sell_crypto",
      status: "in_progress",
      amount: 150000,
      currency: "NGN",
      fee: 2250,
      createdAt: new Date('2024-01-16T14:20:00'),
      trackingNumber: "WR987654321"
    }
  ];

  const getStatusIcon = (status: Transaction['status']) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'in_progress': return <Clock className="h-5 w-5 text-blue-600" />;
      case 'pending': return <AlertCircle className="h-5 w-5 text-yellow-600" />;
      default: return <XCircle className="h-5 w-5 text-red-600" />;
    }
  };

  const getStatusColor = (status: Transaction['status']) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-blue-100 text-blue-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-red-100 text-red-800';
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTab = activeTab === 'all' || transaction.status === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <section className="py-16 bg-background" id="transactions">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-4">
            Transaction History
          </h2>
          <p className="text-xl text-muted-foreground">
            Track all your money transfers and crypto sales
          </p>
        </div>

        <Card className="shadow-xl border-0">
          <CardHeader>
            <CardTitle className="text-2xl">Your Transactions</CardTitle>
            <CardDescription>View and track all your transfers and crypto sales</CardDescription>
          </CardHeader>
          
          <CardContent>
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search transactions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="in_progress">In Progress</TabsTrigger>
                <TabsTrigger value="completed">Completed</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="space-y-4">
              {filteredTransactions.map((transaction) => (
                <Card key={transaction.id} className="border hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(transaction.status)}
                        <div>
                          <h3 className="font-semibold">{transaction.type === 'send' ? 'Send Money' : 'Sell Crypto'}</h3>
                          <p className="text-sm text-muted-foreground">{transaction.id}</p>
                        </div>
                      </div>
                      <Badge className={getStatusColor(transaction.status)}>
                        {transaction.status}
                      </Badge>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Amount</p>
                        <p className="text-xl font-bold">
                          {transaction.currency} {transaction.amount.toLocaleString()}
                        </p>
                      </div>
                      
                      {transaction.recipientAmount && (
                        <div>
                          <p className="text-sm text-muted-foreground">Recipient gets</p>
                          <p className="text-xl font-bold text-primary">
                            {transaction.recipientCurrency} {transaction.recipientAmount.toFixed(2)}
                          </p>
                        </div>
                      )}
                      
                      <div>
                        <p className="text-sm text-muted-foreground">Fee</p>
                        <p className="text-lg font-semibold">
                          {transaction.currency} {transaction.fee.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <p className="text-sm text-muted-foreground">
                        {transaction.createdAt.toLocaleDateString()}
                      </p>
                      <Button 
                        size="sm"
                        className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                        onClick={() => alert('View Details functionality will be implemented soon!')}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
};

export default TransactionDashboard;
