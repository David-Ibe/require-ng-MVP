import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Wallet, 
  History, 
  TrendingUp, 
  TrendingDown,
  Send, 
  Receive, 
  Settings,
  LogOut,
  User,
  Shield,
  AlertCircle,
  CheckCircle2,
  Clock
} from "lucide-react";
import TransactionDashboard from "@/components/features/TransactionDashboard";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useExchangeRate } from "@/contexts/ExchangeRateContext";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";

const Dashboard = () => {
  const { user: authUser, logout } = useAuth();
  const [walletData] = useState({
    ngnBalance: 150000.00,
    usdBalance: 250.50,
    cryptoBalance: 0.25,
    pendingTransfers: 2,
    completedTransfers: 15
  });

  const { 
    getRate, 
    getCryptoPrice, 
    getCryptoPriceChange, 
    formatCryptoPrice, 
    loading 
  } = useExchangeRate();
  const usdToNgn = getRate('USD', 'NGN');
  const btcUsdPrice = getCryptoPrice('BTC');
  const btcChange = getCryptoPriceChange('BTC');
  const ethPrice = getCryptoPrice('ETH');
  const ethChange = getCryptoPriceChange('ETH');
  const btcNgnValue = walletData.cryptoBalance * btcUsdPrice * usdToNgn;
  const navigate = useNavigate();

  // Get user initials for avatar
  const getUserInitials = () => {
    if (authUser) {
      return `${authUser.firstName.charAt(0)}${authUser.lastName.charAt(0)}`.toUpperCase();
    }
    return "U";
  };

  const getFullName = () => {
    if (authUser) {
      return `${authUser.firstName} ${authUser.lastName}`;
    }
    return "User";
  };
  
  // Scroll to top when component mounts
  useScrollToTop();

  const handleUpdateProfile = () => {
    alert('Profile updated successfully!');
  };

  const handleSecurityAction = (action: string) => {
    alert(`${action} functionality will be implemented soon!`);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleSettingsAction = (action: string) => {
    alert(`${action} functionality will be implemented soon!`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                Welcome back, {getFullName()}! 👋
              </h1>
              <p className="text-muted-foreground">
                Manage your account, view transactions, and track your financial activities.
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Member since {authUser?.createdAt ? new Date(authUser.createdAt).toLocaleDateString() : 'Recently'}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant={authUser?.isVerified ? 'default' : 'secondary'} className="flex items-center space-x-1">
                {authUser?.isVerified ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertCircle className="h-3 w-3" />
                )}
                <span>{authUser?.isVerified ? 'Account Verified' : 'Verification Pending'}</span>
              </Badge>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="flex items-center space-x-1">
                <LogOut className="h-3 w-3" />
                <span>Sign Out</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">NGN Balance</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₦{walletData.ngnBalance.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground">
                Available for transfers
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Bitcoin Holdings</CardTitle>
              <div className="flex items-center space-x-1">
                {btcChange >= 0 ? (
                  <TrendingUp className="h-4 w-4 text-green-600" />
                ) : (
                  <TrendingDown className="h-4 w-4 text-red-600" />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{walletData.cryptoBalance} BTC</div>
              <div className="flex flex-col space-y-1">
                <p className="text-xs text-muted-foreground">
                  ≈ ₦{loading ? '...' : btcNgnValue.toLocaleString()}
                </p>
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium">
                    {formatCryptoPrice('BTC')}
                  </span>
                  <span className={`text-xs ${btcChange >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {btcChange >= 0 ? '+' : ''}{btcChange.toFixed(2)}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">KYC Status</CardTitle>
              <Shield className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <Badge variant={user.kycStatus === "verified" ? "default" : "secondary"}>
                {user.kycStatus === "verified" ? "Verified" : "Pending"}
              </Badge>
              <p className="text-xs text-muted-foreground mt-1">
                Account verified
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Content */}
        <Tabs defaultValue="transactions" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="transactions">Transactions</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="transactions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Transaction History
                </CardTitle>
                <CardDescription>
                  View all your recent transactions and transfer history
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TransactionDashboard />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Manage your account details and personal information
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center space-x-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={authUser?.profileImage} />
                    <AvatarFallback className="bg-gradient-to-br from-brand-blue to-brand-green text-white text-lg font-bold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="text-lg font-semibold">{getFullName()}</h3>
                    <p className="text-muted-foreground">{authUser?.email}</p>
                    <p className="text-muted-foreground">{authUser?.phone || 'Phone not provided'}</p>
                    <Badge variant={authUser?.isVerified ? 'default' : 'secondary'} className="text-xs">
                      {authUser?.isVerified ? 'Verified Account' : 'Unverified'}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">First Name</label>
                    <input 
                      type="text" 
                      defaultValue={authUser?.firstName}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Last Name</label>
                    <input 
                      type="text" 
                      defaultValue={authUser?.lastName}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Email Address</label>
                    <input 
                      type="email" 
                      defaultValue={authUser?.email}
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                      disabled
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Phone Number</label>
                    <input 
                      type="tel" 
                      defaultValue={authUser?.phone || ''}
                      placeholder="Add your phone number"
                      className="w-full mt-1 px-3 py-2 border border-input rounded-md bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">KYC Status</label>
                    <div className="mt-1">
                      <Badge variant={user.kycStatus === "verified" ? "default" : "secondary"}>
                        {user.kycStatus === "verified" ? "Verified" : "Pending"}
                      </Badge>
                    </div>
                  </div>
                </div>

                <Button 
                  onClick={handleUpdateProfile}
                  className="w-full text-sm sm:text-base px-4 py-2 sm:px-6 sm:py-3"
                >
                  Update Profile
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Settings
                </CardTitle>
                <CardDescription>
                  Manage your account security and authentication settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Two-Factor Authentication</h4>
                    <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Two-Factor Authentication')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Enable
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Change Password</h4>
                    <p className="text-sm text-muted-foreground">Update your account password</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Change Password')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Change
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Login History</h4>
                    <p className="text-sm text-muted-foreground">View recent login activity</p>
                  </div>
                  <Button 
                    onClick={() => handleSecurityAction('Login History')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    View
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Account Settings
                </CardTitle>
                <CardDescription>
                  Customize your account preferences and notifications
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Email Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive email updates about transactions</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('Email Notifications')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Configure
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">SMS Notifications</h4>
                    <p className="text-sm text-muted-foreground">Receive SMS updates about transactions</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('SMS Notifications')}
                    variant="outline" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Configure
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-red-600">Delete Account</h4>
                    <p className="text-sm text-muted-foreground">Permanently delete your account</p>
                  </div>
                  <Button 
                    onClick={() => handleSettingsAction('Delete Account')}
                    variant="destructive" 
                    className="text-sm sm:text-base px-3 py-2 sm:px-4 sm:py-2"
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;
