import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Gavel, Trophy, TrendingUp, Shield, Monitor, Video, Smartphone, Users, Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import bannerImage from "@assets/banner-5_1759658828492.png";
import heroBg from "@assets/banner-bg-3_1759659024930.png";

export default function Landing() {
  const ctaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    
    if (!prefersReducedMotion && ctaRef.current) {
      ctaRef.current.classList.add('animate-pulse-once');
      setTimeout(() => {
        ctaRef.current?.classList.remove('animate-pulse-once');
      }, 2000);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-primary-foreground rounded-lg w-10 h-10 flex items-center justify-center">
                <Gavel className="h-6 w-6" />
              </div>
              <h1 className="text-xl font-bold text-foreground">Media Bids</h1>
            </div>
            <div className="flex gap-3">
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-signup"
              >
                Sign Up
              </Button>
              <Button 
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-login"
              >
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section 
        className="relative w-full overflow-hidden"
        role="banner"
        aria-label="Banner: Register and bid to stand a chance to win your bid"
        style={{
          backgroundImage: `url(${heroBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        {/* Overlay for better text readability */}
        <div className="absolute inset-0 bg-primary/20 pointer-events-none" aria-hidden="true" />
        
        {/* Decorative sparkles */}
        <div className="absolute top-8 left-[10%] opacity-30 animate-pulse" aria-hidden="true">
          <Sparkles className="h-8 w-8 text-white" />
        </div>
        <div className="absolute bottom-8 right-[15%] opacity-30 animate-pulse" style={{ animationDelay: '1s' }} aria-hidden="true">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
            {/* Left Column - Text Content */}
            <div className="text-center lg:text-left">
              {/* Screen reader description */}
              <div className="sr-only">
                Register and bid to stand a chance to win your bid. Sign up, place your bid and you could win — simple, fast, fair.
              </div>
              
              {/* Main Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-white mb-4 sm:mb-6 leading-tight drop-shadow-lg">
                Register & Bid to stand a chance to win your bid!
              </h1>
              
              {/* Subtext */}
              <p className="text-base sm:text-lg md:text-xl text-white/95 mb-8 sm:mb-10 font-medium drop-shadow-md">
                Sign up, place your bid and you could win, simple, fast, fair.
              </p>
              
              {/* CTA Button */}
              <Button 
                ref={ctaRef}
                size="lg"
                variant="secondary"
                onClick={() => window.location.href = '/api/login'}
                data-testid="button-register-bid"
                aria-label="Register & Bid - Get started with your first bid"
                className="text-base sm:text-lg px-8 sm:px-12 py-4 sm:py-6 h-auto font-bold shadow-2xl hover:shadow-3xl transform hover:scale-105 transition-all duration-300 ease-out focus:ring-4 focus:ring-white/50 focus:ring-offset-4 focus:ring-offset-transparent bg-white text-primary hover:bg-white/90"
              >
                <Gavel className="mr-2 h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                Register & Bid
              </Button>
            </div>

            {/* Right Column - Banner Image */}
            <div className="relative hidden lg:block">
              <img 
                src={bannerImage} 
                alt="Professional bidder analyzing auction data and placing bids on digital advertising inventory"
                className="w-full h-auto object-contain drop-shadow-2xl"
                data-testid="img-hero-banner"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Why Choose Media Bids?</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Our platform combines cutting-edge technology with transparent processes to deliver 
              the best media buying experience.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card data-testid="card-feature-1">
              <CardContent className="p-6 text-center">
                <div className="bg-primary/10 text-primary rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Gavel className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Real-Time Bidding</h3>
                <p className="text-muted-foreground">
                  Participate in live auctions with instant updates and countdown timers.
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-feature-2">
              <CardContent className="p-6 text-center">
                <div className="bg-accent/10 text-accent rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Transparent Pricing</h3>
                <p className="text-muted-foreground">
                  See all bid history and pricing with complete transparency.
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-feature-3">
              <CardContent className="p-6 text-center">
                <div className="bg-chart-1/10 text-chart-1 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <TrendingUp className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Advanced Analytics</h3>
                <p className="text-muted-foreground">
                  Track performance with detailed analytics and spending insights.
                </p>
              </CardContent>
            </Card>

            <Card data-testid="card-feature-4">
              <CardContent className="p-6 text-center">
                <div className="bg-chart-2/10 text-chart-2 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                  <Trophy className="h-8 w-8" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">Premium Inventory</h3>
                <p className="text-muted-foreground">
                  Access high-quality media placements from top publishers.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Media Assets Section */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">Premium Media Assets Available</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Discover high-impact advertising opportunities across diverse media channels and locations
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card data-testid="card-digienge-kiosk">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center">
                    <Monitor className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">DigiEngage Kiosk Screen Advertising</h3>
                    <p className="text-sm text-muted-foreground">Interactive digital kiosks</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Premium interactive digital kiosk displays strategically placed in high-traffic locations for maximum engagement.
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>• 60,000+ daily interactions</span>
                  <span>Starting from R3,500</span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-digienge-static">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="bg-accent/10 text-accent rounded-full w-12 h-12 flex items-center justify-center">
                    <Monitor className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Static Advertising on DigiEngage</h3>
                    <p className="text-sm text-muted-foreground">Digital static displays</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  High-quality static digital displays on DigiEngage platforms for sustained brand visibility and impact.
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>• 45,000+ daily impressions</span>
                  <span>Starting from R2,800</span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-large-digital-displays">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="bg-chart-1/10 text-chart-1 rounded-full w-12 h-12 flex items-center justify-center">
                    <Video className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">Large Digital Displays in Malls</h3>
                    <p className="text-sm text-muted-foreground">Premium mall locations</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Massive digital displays positioned in major shopping centers for maximum visibility and consumer engagement.
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>• 80,000+ daily shoppers</span>
                  <span>Starting from R6,500</span>
                </div>
              </CardContent>
            </Card>

            <Card data-testid="card-promocourt-activations">
              <CardContent className="p-6">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="bg-chart-2/10 text-chart-2 rounded-full w-12 h-12 flex items-center justify-center">
                    <Users className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">PromoCourt Activations</h3>
                    <p className="text-sm text-muted-foreground">Event-based marketing</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3">
                  Experiential marketing activations in promotional courts for direct consumer engagement and brand interaction.
                </p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>• 25,000+ event participants</span>
                  <span>Starting from R4,200</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div data-testid="stat-inventory">
              <div className="text-4xl font-bold text-primary mb-2">10,000+</div>
              <div className="text-lg text-muted-foreground">Media Placements</div>
            </div>
            <div data-testid="stat-advertisers">
              <div className="text-4xl font-bold text-accent mb-2">500+</div>
              <div className="text-lg text-muted-foreground">Active Advertisers</div>
            </div>
            <div data-testid="stat-success">
              <div className="text-4xl font-bold text-chart-1 mb-2">95%</div>
              <div className="text-lg text-muted-foreground">Success Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">
            Ready to Start Bidding?
          </h2>
          <p className="text-lg text-muted-foreground mb-8">
            Join thousands of advertisers who trust Media Bids for their programmatic advertising needs.
          </p>
          <Button 
            size="lg" 
            onClick={() => window.location.href = '/api/login'}
            data-testid="button-join-now"
          >
            Join Now - It's Free
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-primary text-primary-foreground rounded-lg w-8 h-8 flex items-center justify-center">
                <Gavel className="h-4 w-4" />
              </div>
              <span className="font-semibold text-foreground">Media Bids</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2025 Media Bids. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
