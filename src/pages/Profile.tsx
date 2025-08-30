import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  ArrowLeft, 
  Sparkles, 
  ChevronRight, 
  User, 
  Building2, 
  Shield, 
  Settings, 
  DollarSign, 
  MessageCircle,
  LogOut,
  Eye,
  EyeOff,
  Phone,
  Mail,
  Calendar,
  MapPin,
  CheckCircle,
  AlertCircle,
  Clock,
  Star
} from "lucide-react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useScrollToTop } from "@/hooks";
import { toast } from "sonner";

interface UserTier {
  level: number;
  name: string;
  color: string;
  limits: {
    dailySend: number;
    monthlySend: number;
    dailyReceive: number;
    monthlyReceive: number;
  };
  benefits: string[];
}

const Profile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showBalance, setShowBalance] = useState(true);
  const [loading, setLoading] = useState(false);

  useScrollToTop();

  // Tier system based on user verification and activity
  const getUserTier = (): UserTier => {
    if (!user) return defaultTier;
    
    // Determine tier based on verification status and account age
    const accountAge = new Date().getTime() - new Date(user.createdAt).getTime();
    const daysSinceCreation = Math.floor(accountAge / (1000 * 60 * 60 * 24));
    
    if (user.isVerified && daysSinceCreation > 90) {
      return tier3;
    } else if (user.isVerified && daysSinceCreation > 30) {
      return tier2;
    } else if (user.isVerified) {
      return tier1;
    } else {
      return defaultTier;
    }
  };

  const defaultTier: UserTier = {
    level: 0,
    name: "Unverified",
    color: "bg-gray-500",
    limits: {
      dailySend: 50000,
      monthlySend: 500000,
      dailyReceive: 100000,
      monthlyReceive: 1000000
    },
    benefits: ["Basic transfers", "Email support"]
  };

  const tier1: UserTier = {
    level: 1,
    name: "Tier 1",
    color: "bg-green-500",
    limits: {
      dailySend: 100000,
      monthlySend: 1000000,
      dailyReceive: 200000,
      monthlyReceive: 2000000
    },
    benefits: ["Higher limits", "Priority support", "Lower fees"]
  };

  const tier2: UserTier = {
    level: 2,
    name: "Tier 2",
    color: "bg-blue-500",
    limits: {
      dailySend: 500000,
      monthlySend: 5000000,
      dailyReceive: 1000000,
      monthlyReceive: 10000000
    },
    benefits: ["Premium limits", "24/7 support", "VIP rates", "Dedicated account manager"]
  };

  const tier3: UserTier = {
    level: 3,
    name: "Tier 3",
    color: "bg-purple-500",
    limits: {
      dailySend: 1000000,
      monthlySend: 10000000,
      dailyReceive: 2000000,
      monthlyReceive: 20000000
    },
    benefits: ["Unlimited transfers", "Premium support", "Best rates", "Personal concierge", "Exclusive features"]
  };

  const currentTier = getUserTier();

  const accountSettings = [
    {
      id: "verification",
      title: "Verification and limits",
      description: "Manage your account verification and tier limits",
      icon: <User className="h-5 w-5" />,
      color: "bg-purple-500",
      route: "/verification"
    },
    {
      id: "payment",
      title: "Payment methods",
      description: "Manage saved bank accounts",
      icon: <Building2 className="h-5 w-5" />,
      color: "bg-blue-500",
      route: "/payment-methods"
    },
    {
      id: "security",
      title: "Security",
      description: "Manage password, PIN & 2FA",
      icon: <Shield className="h-5 w-5" />,
      color: "bg-green-500",
      route: "/security"
    },
    {
      id: "preferences",
      title: "Preferences",
      description: "Manage notifications & languages",
      icon: <Settings className="h-5 w-5" />,
      color: "bg-orange-500",
      route: "/preferences"
    },
    {
      id: "referrals",
      title: "Referrals & Rewards",
      description: "Earn money for referring your friends and performing tasks",
      icon: <DollarSign className="h-5 w-5" />,
      color: "bg-yellow-500",
      route: "/referrals"
    },
    {
      id: "support",
      title: "Support",
      description: "Contact us for some help",
      icon: <MessageCircle className="h-5 w-5" />,
      color: "bg-red-500",
      route: "/support"
    }
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully!');
  };

  const handleGetHelp = () => {
    navigate('/support');
  };

  const handleBack = () => {
    navigate(-1);
  };

  const handleSettingClick = (route: string) => {
    navigate(route);
  };

  const getUserInitials = () => {
    if (user) {
      return `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
    }
    return "U";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
              <User className="h-8 w-8 text-gray-400" />
            </div>
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile Not Found</h2>
            <p className="text-gray-600 mb-4">Please sign in to view your profile</p>
            <Button onClick={() => navigate('/signin')}>
              Sign In
            </Button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      {/* Mobile Header */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="h-8 w-8 p-0 text-gray-600"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        
        <Button
          onClick={handleGetHelp}
          className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium px-3 py-1 rounded-full text-sm flex items-center gap-1"
        >
          <Sparkles className="h-3 w-3" />
          Get Help
        </Button>
      </div>

      <main className="container mx-auto px-4 py-6 max-w-2xl">
        {/* My Profile Section */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">My profile</h1>
          
          <Card className="bg-white shadow-sm border border-gray-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Avatar className="w-16 h-16 border-2 border-gray-200">
                    <AvatarImage src={user.profileImage} alt={`${user.firstName} ${user.lastName}`} />
                    <AvatarFallback className="bg-yellow-400 text-black text-lg font-semibold">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">
                      {user.firstName} {user.lastName}
                    </h2>
                    <p className="text-gray-600 text-sm mb-2">{user.email}</p>
                    <Badge 
                      className={`${currentTier.color} text-white border-0 px-3 py-1 text-sm font-medium`}
                    >
                      {currentTier.name}
                    </Badge>
                  </div>
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/edit-profile')}
                  className="h-8 w-8 p-0 text-gray-400 hover:text-gray-600"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Account Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Account</h2>
          
          <div className="space-y-3">
            {accountSettings.map((setting) => (
              <Card 
                key={setting.id}
                className="bg-white shadow-sm border border-gray-200 cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleSettingClick(setting.route)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 ${setting.color} rounded-full flex items-center justify-center text-white`}>
                        {setting.icon}
                      </div>
                      
                      <div>
                        <h3 className="font-semibold text-gray-900">{setting.title}</h3>
                        <p className="text-sm text-gray-600">{setting.description}</p>
                      </div>
                    </div>
                    
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Tier Information */}
        <div className="mb-8">
          <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-purple-900">
                <Star className="h-5 w-5" />
                Your Tier Benefits
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-600">Daily Send Limit:</p>
                  <p className="font-semibold text-purple-900">
                    ₦{currentTier.limits.dailySend.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600">Monthly Send Limit:</p>
                  <p className="font-semibold text-purple-900">
                    ₦{currentTier.limits.monthlySend.toLocaleString()}
                  </p>
                </div>
              </div>
              
              <div className="space-y-2">
                <p className="text-sm font-medium text-purple-900">Benefits:</p>
                <ul className="space-y-1">
                  {currentTier.benefits.map((benefit, index) => (
                    <li key={index} className="text-sm text-gray-700 flex items-center gap-2">
                      <CheckCircle className="h-3 w-3 text-green-500" />
                      {benefit}
                    </li>
                  ))}
                </ul>
              </div>
              
              {currentTier.level < 3 && (
                <div className="bg-white rounded-lg p-3 border border-purple-200">
                  <p className="text-sm text-purple-900 font-medium mb-2">
                    Upgrade to unlock more benefits!
                  </p>
                  <Button 
                    size="sm" 
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                    onClick={() => navigate('/verification')}
                  >
                    Upgrade Tier
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Account Information */}
        <div className="mb-8">
          <Card className="bg-white shadow-sm border border-gray-200">
            <CardHeader>
              <CardTitle className="text-lg font-semibold text-gray-900">Account Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-medium text-gray-900">{user.email}</p>
                  </div>
                </div>
                
                {user.phone && (
                  <div className="flex items-center gap-3">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <div>
                      <p className="text-sm text-gray-600">Phone</p>
                      <p className="font-medium text-gray-900">{user.phone}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Member Since</p>
                    <p className="font-medium text-gray-900">{formatDate(user.createdAt)}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-4 w-4 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">Verification Status</p>
                    <p className="font-medium text-gray-900">
                      {user.isVerified ? 'Verified' : 'Unverified'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Logout Button */}
        <div className="text-center">
          <Button
            variant="outline"
            onClick={handleLogout}
            className="border-red-200 text-red-600 hover:bg-red-50 hover:border-red-300"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Profile;
