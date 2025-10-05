import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import NotificationToast from "@/components/NotificationToast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Monitor, Video, Smartphone, Users, Eye, Plus, Calendar, Clock, MapPin, Image, Ruler, TrendingUp, UserCircle2, DollarSign, Building2, Upload } from "lucide-react";
import { MediaInventory, insertMediaInventorySchema, type InsertMediaInventory, insertAuctionSchema, type InsertAuction, type User } from "@shared/schema";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { UploadResult } from "@uppy/core";

// Create a dedicated form schema for auction creation that only includes client-controlled fields
const createAuctionFormSchema = z.object({
  inventoryId: z.string(),
  endTime: z.string().refine((val) => {
    const date = new Date(val);
    const now = new Date();
    const minTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
    const maxTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
    return date >= minTime && date <= maxTime;
  }, {
    message: "Auction end time must be between 1 hour and 30 days from now"
  })
});

type CreateAuctionFormData = z.infer<typeof createAuctionFormSchema>;

function InventoryDetailsDialog({ inventory }: { inventory: MediaInventory }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          disabled={!inventory.isActive}
          data-testid={`button-view-details-${inventory.id}`}
        >
          <Eye className="h-4 w-4 mr-2" />
          View Details
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl">{inventory.title}</DialogTitle>
          <p className="text-muted-foreground">{inventory.description}</p>
        </DialogHeader>
        
        <ScrollArea className="h-[70vh] pr-4">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="location">Location</TabsTrigger>
              <TabsTrigger value="traffic">Traffic</TabsTrigger>
              <TabsTrigger value="demographics">Demographics</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Venue Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Format</p>
                      <p className="text-base capitalize">{inventory.format}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Venue Type</p>
                      <p className="text-base">{inventory.venueType || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Platform</p>
                      <p className="text-base">{inventory.platformName || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Placement</p>
                      <p className="text-base">{inventory.placement || 'N/A'}</p>
                    </div>
                  </div>
                  
                  {inventory.images && inventory.images.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Images</p>
                        <div className="grid grid-cols-3 gap-2">
                          {inventory.images.map((img, idx) => (
                            <img 
                              key={idx}
                              src={img} 
                              alt={`${inventory.title} ${idx + 1}`}
                              className="w-full h-32 object-cover rounded-lg"
                              data-testid={`img-inventory-${idx}`}
                            />
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Ruler className="h-5 w-5" />
                    Screen Specifications
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Dimensions</p>
                      <p className="text-base">{inventory.dimensions || 'N/A'}</p>
                    </div>
                    {inventory.screenWidth && inventory.screenHeight && (
                      <>
                        <div>
                          <p className="text-sm font-medium text-muted-foreground">Screen Size</p>
                          <p className="text-base">
                            {inventory.screenWidth} x {inventory.screenHeight} {inventory.screenUnit || 'px'}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    Pricing Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Reserve Price</p>
                      <p className="text-2xl font-bold">R{parseFloat(inventory.reservePrice).toLocaleString('en-ZA')}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Estimated Impressions</p>
                      <p className="text-2xl font-bold">{inventory.estimatedImpressions?.toLocaleString() || 'N/A'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="location" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Location Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Province</p>
                      <p className="text-base">{inventory.province || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Town</p>
                      <p className="text-base">{inventory.town || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Suburb</p>
                      <p className="text-base">{inventory.suburb || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Mall/Venue Name</p>
                      <p className="text-base">{inventory.mallName || 'N/A'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="traffic" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingUp className="h-5 w-5" />
                    Traffic & Impact Metrics
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-primary/10 p-4 rounded-lg">
                      <p className="text-sm font-medium text-muted-foreground">Monthly Footcount</p>
                      <p className="text-3xl font-bold text-primary">
                        {inventory.monthlyFootcount?.toLocaleString() || 'N/A'}
                      </p>
                    </div>
                    <div className="bg-accent/10 p-4 rounded-lg">
                      <p className="text-sm font-medium text-muted-foreground">Monthly Impacts</p>
                      <p className="text-3xl font-bold text-accent">
                        {inventory.monthlyImpacts?.toLocaleString() || 'N/A'}
                      </p>
                    </div>
                  </div>
                  
                  {inventory.peakHours && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Peak Hours</p>
                      <Badge variant="secondary" className="text-base">
                        {inventory.peakHours}
                      </Badge>
                    </div>
                  )}

                  {inventory.audienceDescription && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Audience Description</p>
                        <p className="text-base">{inventory.audienceDescription}</p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="demographics" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <UserCircle2 className="h-5 w-5" />
                    SEM Demographic Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {inventory.primaryAudience && (
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="text-sm font-medium text-muted-foreground mb-1">Primary Audience</p>
                      <p className="text-lg font-medium">{inventory.primaryAudience}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-base font-semibold mb-3">Age Distribution</p>
                    <div className="space-y-2">
                      {inventory.ageGroup18_24 !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-24">18-24 years</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-primary h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.ageGroup18_24}%` }}
                            >
                              <span className="text-xs text-primary-foreground font-medium">
                                {inventory.ageGroup18_24}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.ageGroup25_34 !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-24">25-34 years</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-primary h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.ageGroup25_34}%` }}
                            >
                              <span className="text-xs text-primary-foreground font-medium">
                                {inventory.ageGroup25_34}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.ageGroup35_44 !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-24">35-44 years</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-primary h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.ageGroup35_44}%` }}
                            >
                              <span className="text-xs text-primary-foreground font-medium">
                                {inventory.ageGroup35_44}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.ageGroup45_54 !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-24">45-54 years</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-primary h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.ageGroup45_54}%` }}
                            >
                              <span className="text-xs text-primary-foreground font-medium">
                                {inventory.ageGroup45_54}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.ageGroup55Plus !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-24">55+ years</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-primary h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.ageGroup55Plus}%` }}
                            >
                              <span className="text-xs text-primary-foreground font-medium">
                                {inventory.ageGroup55Plus}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <p className="text-base font-semibold mb-3">Gender Distribution</p>
                    <div className="grid grid-cols-2 gap-4">
                      {inventory.genderMale !== null && (
                        <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg">
                          <p className="text-sm text-muted-foreground">Male</p>
                          <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                            {inventory.genderMale}%
                          </p>
                        </div>
                      )}
                      {inventory.genderFemale !== null && (
                        <div className="bg-pink-50 dark:bg-pink-950 p-4 rounded-lg">
                          <p className="text-sm text-muted-foreground">Female</p>
                          <p className="text-3xl font-bold text-pink-600 dark:text-pink-400">
                            {inventory.genderFemale}%
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <p className="text-base font-semibold mb-3">Income Distribution</p>
                    <div className="space-y-2">
                      {inventory.incomeLow !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-32">Low Income</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-chart-1 h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.incomeLow}%` }}
                            >
                              <span className="text-xs text-white font-medium">
                                {inventory.incomeLow}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.incomeMiddle !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-32">Middle Income</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-chart-2 h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.incomeMiddle}%` }}
                            >
                              <span className="text-xs text-white font-medium">
                                {inventory.incomeMiddle}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                      {inventory.incomeHigh !== null && (
                        <div className="flex items-center gap-3">
                          <span className="text-sm w-32">High Income</span>
                          <div className="flex-1 bg-muted rounded-full h-6">
                            <div 
                              className="bg-chart-3 h-6 rounded-full flex items-center justify-end pr-2"
                              style={{ width: `${inventory.incomeHigh}%` }}
                            >
                              <span className="text-xs text-white font-medium">
                                {inventory.incomeHigh}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {inventory.topCategories && inventory.topCategories.length > 0 && (
                    <>
                      <Separator />
                      <div>
                        <p className="text-base font-semibold mb-2">Top Categories</p>
                        <div className="flex flex-wrap gap-2">
                          {inventory.topCategories.map((category, idx) => (
                            <Badge key={idx} variant="secondary">
                              {category}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function CreateAuctionDialog({ inventory }: { inventory: MediaInventory }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<CreateAuctionFormData>({
    resolver: zodResolver(createAuctionFormSchema),
    defaultValues: {
      inventoryId: inventory.id,
      endTime: "",
    },
  });

  const createAuctionMutation = useMutation({
    mutationFn: async (data: CreateAuctionFormData) => {
      // Convert the form data to the proper API format
      const auctionData = {
        inventoryId: data.inventoryId,
        endTime: new Date(data.endTime).toISOString(), // Convert string to ISO date string
      };
      const response = await apiRequest("POST", "/api/auctions", auctionData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/auctions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      toast({
        title: "Success",
        description: "Auction created successfully!",
      });
      setOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create auction. Please try again.",
        variant: "destructive",
      });
      console.error("Error creating auction:", error);
    },
  });

  const onSubmit = (data: CreateAuctionFormData) => {
    createAuctionMutation.mutate(data);
  };

  const now = new Date();
  const minEndTime = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour from now
  const maxEndTime = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000); // 30 days from now
  
  const formatDateTimeLocal = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" data-testid={`button-create-auction-${inventory.id}`}>
          <Calendar className="h-4 w-4 mr-2" />
          Create Auction
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create Auction</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <h4 className="font-medium text-foreground">Inventory Item</h4>
              <div className="bg-muted p-3 rounded-lg">
                <p className="font-medium text-sm">{inventory.title}</p>
                <p className="text-xs text-muted-foreground">{inventory.placement}</p>
                <p className="text-xs text-muted-foreground">Reserve: R{parseFloat(inventory.reservePrice).toLocaleString('en-ZA')}</p>
              </div>
            </div>

            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Auction End Time *</FormLabel>
                  <FormControl>
                    <Input 
                      type="datetime-local" 
                      {...field}
                      min={formatDateTimeLocal(minEndTime)}
                      max={formatDateTimeLocal(maxEndTime)}
                      data-testid="input-end-time" 
                    />
                  </FormControl>
                  <FormMessage />
                  <p className="text-xs text-muted-foreground">
                    Minimum: 1 hour from now, Maximum: 30 days
                  </p>
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                data-testid="button-cancel-auction"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createAuctionMutation.isPending}
                data-testid="button-submit-auction"
              >
                {createAuctionMutation.isPending ? "Creating..." : "Create Auction"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function CreateInventoryDialog() {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm<InsertMediaInventory>({
    resolver: zodResolver(insertMediaInventorySchema),
    defaultValues: {
      title: "",
      description: "",
      format: "banner" as const,
      dimensions: "",
      audienceDescription: "",
      estimatedImpressions: 0,
      platformName: "",
      placement: "",
      reservePrice: "0.00",
      isActive: true,
      province: "",
      town: "",
      suburb: "",
      mallName: "",
      venueType: "",
      images: [],
      screenWidth: 0,
      screenHeight: 0,
      screenUnit: "cm",
      monthlyFootcount: 0,
      monthlyImpacts: 0,
      peakHours: "",
      ageGroup18_24: 0,
      ageGroup25_34: 0,
      ageGroup35_44: 0,
      ageGroup45_54: 0,
      ageGroup55Plus: 0,
      genderMale: 0,
      genderFemale: 0,
      incomeLow: 0,
      incomeMiddle: 0,
      incomeHigh: 0,
      primaryAudience: "",
      topCategories: [],
    },
  });

  const createInventoryMutation = useMutation({
    mutationFn: async (data: InsertMediaInventory) => {
      const response = await apiRequest("POST", "/api/inventory", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
      toast({
        title: "Success",
        description: "Inventory item created successfully!",
      });
      setOpen(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create inventory item. Please try again.",
        variant: "destructive",
      });
      console.error("Error creating inventory:", error);
    },
  });

  const onSubmit = (data: InsertMediaInventory) => {
    createInventoryMutation.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button data-testid="button-create-inventory">
          <Plus className="h-4 w-4 mr-2" />
          Create Inventory
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>Create New Media Inventory</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <ScrollArea className="h-[65vh] pr-4">
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="basic">Basic Info</TabsTrigger>
                  <TabsTrigger value="location">Location</TabsTrigger>
                  <TabsTrigger value="traffic">Traffic</TabsTrigger>
                  <TabsTrigger value="demographics">Demographics</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title *</FormLabel>
                          <FormControl>
                            <Input placeholder="Ad slot title" {...field} data-testid="input-title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="format"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Format *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-format">
                                <SelectValue placeholder="Select format" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="banner">DigiEngage</SelectItem>
                              <SelectItem value="video">Static</SelectItem>
                              <SelectItem value="mobile">Large Digital</SelectItem>
                              <SelectItem value="native">Native</SelectItem>
                              <SelectItem value="display">Display</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe the ad placement..." {...field} value={field.value || ""} data-testid="input-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="dimensions"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Dimensions</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., 728x90" {...field} value={field.value || ""} data-testid="input-dimensions" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="estimatedImpressions"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Estimated Impressions</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Expected impressions" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-impressions" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="platformName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Platform Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Digital, Static" {...field} value={field.value || ""} data-testid="input-platform" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="placement"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Placement</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Full screen, Above fold" {...field} value={field.value || ""} data-testid="input-placement" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="audienceDescription"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Audience Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe the target audience..." {...field} value={field.value || ""} data-testid="input-audience" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="reservePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reserve Price (R) *</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="Minimum bid amount" 
                            {...field} 
                            data-testid="input-reserve-price"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="location" className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="province"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Province</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Gauteng" {...field} value={field.value || ""} data-testid="input-province" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="town"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Town</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Johannesburg" {...field} value={field.value || ""} data-testid="input-town" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="suburb"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Suburb</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Sandton" {...field} value={field.value || ""} data-testid="input-suburb" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="mallName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Mall/Venue Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Sandton City" {...field} value={field.value || ""} data-testid="input-mall-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="venueType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Venue Type</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Shopping Mall, Airport, Transit Hub" {...field} value={field.value || ""} data-testid="input-venue-type" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-3">
                    <FormLabel>Images</FormLabel>
                    <div className="flex items-center gap-4">
                      <ObjectUploader
                        maxNumberOfFiles={5}
                        maxFileSize={10485760}
                        onGetUploadParameters={async (file) => {
                          const response = await apiRequest("POST", "/api/objects/upload");
                          const data = await response.json();
                          return {
                            method: "PUT" as const,
                            url: data.uploadURL,
                            headers: {
                              'Content-Type': file.type || 'application/octet-stream'
                            }
                          };
                        }}
                        onComplete={async (result: UploadResult<Record<string, unknown>, Record<string, unknown>>) => {
                          if (!result.successful || result.successful.length === 0) return;
                          
                          const currentImages = form.getValues("images") || [];
                          const newImages = await Promise.all(
                            result.successful.map(async (file) => {
                              const response = await apiRequest("PUT", "/api/inventory-images", {
                                imageURL: file.uploadURL,
                              });
                              const data = await response.json();
                              return data.objectPath;
                            })
                          );
                          form.setValue("images", [...currentImages, ...newImages]);
                          toast({
                            title: "Success",
                            description: `${newImages.length} image(s) uploaded successfully!`,
                          });
                        }}
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Images
                      </ObjectUploader>
                      <span className="text-sm text-muted-foreground">
                        {form.watch("images")?.length || 0} image(s) uploaded
                      </span>
                    </div>
                    {form.watch("images") && form.watch("images")!.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {form.watch("images")!.map((img, idx) => (
                          <div key={idx} className="relative">
                            <img 
                              src={img} 
                              alt={`Upload ${idx + 1}`}
                              className="w-full h-24 object-cover rounded-lg"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="traffic" className="space-y-4 mt-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="screenWidth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Screen Width</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Width" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-screen-width" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="screenHeight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Screen Height</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Height" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-screen-height" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="screenUnit"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value || "cm"}>
                            <FormControl>
                              <SelectTrigger data-testid="select-screen-unit">
                                <SelectValue placeholder="Select unit" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="cm">cm</SelectItem>
                              <SelectItem value="inches">inches</SelectItem>
                              <SelectItem value="px">px</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="monthlyFootcount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Monthly Footcount</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Average monthly foot traffic" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-monthly-footcount" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="monthlyImpacts"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Monthly Impacts</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              placeholder="Estimated monthly ad impressions" 
                              {...field}
                              value={field.value || 0}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              data-testid="input-monthly-impacts" 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="peakHours"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Peak Hours</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., 9AM-12PM, 5PM-8PM" {...field} value={field.value || ""} data-testid="input-peak-hours" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>

                <TabsContent value="demographics" className="space-y-4 mt-4">
                  <FormField
                    control={form.control}
                    name="primaryAudience"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Audience</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Upmarket shoppers, Business travelers" {...field} value={field.value || ""} data-testid="input-primary-audience" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div>
                    <p className="text-sm font-medium mb-3">Age Distribution (%)</p>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <FormField
                        control={form.control}
                        name="ageGroup18_24"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>18-24</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-age-18-24" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="ageGroup25_34"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>25-34</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-age-25-34" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="ageGroup35_44"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>35-44</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-age-35-44" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="ageGroup45_54"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>45-54</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-age-45-54" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="ageGroup55Plus"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>55+</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-age-55-plus" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-3">Gender Distribution (%)</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="genderMale"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Male</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-gender-male" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="genderFemale"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Female</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-gender-female" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-3">Income Distribution (%)</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="incomeLow"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Low Income</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-income-low" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="incomeMiddle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Middle Income</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-income-middle" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="incomeHigh"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>High Income</FormLabel>
                            <FormControl>
                              <Input 
                                type="number" 
                                min="0" 
                                max="100"
                                placeholder="%" 
                                {...field}
                                value={field.value || 0}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                data-testid="input-income-high" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="topCategories"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Top Categories (comma-separated)</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g., Retail, Fashion, Electronics" 
                            {...field}
                            value={field.value?.join(', ') || ""}
                            onChange={(e) => field.onChange(e.target.value.split(',').map(cat => cat.trim()).filter(Boolean))}
                            data-testid="input-top-categories" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </TabsContent>
              </Tabs>
            </ScrollArea>

            <div className="flex justify-end gap-4 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createInventoryMutation.isPending}
                data-testid="button-submit"
              >
                {createInventoryMutation.isPending ? "Creating..." : "Create Inventory"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Inventory() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  const { data: inventory = [] } = useQuery<MediaInventory[]>({
    queryKey: ['/api/inventory'],
    enabled: !!isAuthenticated,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'mobile':
        return <Smartphone className="h-5 w-5" />;
      default:
        return <Monitor className="h-5 w-5" />;
    }
  };

  const getFormatColor = (format: string) => {
    switch (format) {
      case 'video':
        return 'bg-accent/10 text-accent';
      case 'mobile':
        return 'bg-chart-1/10 text-chart-1';
      default:
        return 'bg-primary/10 text-primary';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <NotificationToast />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Available Media Inventory</CardTitle>
                {(user?.role === 'admin' || user?.role === 'super_admin') && <CreateInventoryDialog />}
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-4 font-medium text-muted-foreground">Ad Slot</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Format</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Audience</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Impressions</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Reserve Price</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Status</th>
                      <th className="text-left p-4 font-medium text-muted-foreground">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {inventory.map((item) => (
                      <tr key={item.id} className="hover:bg-muted/50" data-testid={`row-inventory-${item.id}`}>
                        <td className="p-4">
                          <div className="flex items-center space-x-3">
                            <div className={`rounded-lg w-10 h-10 flex items-center justify-center ${getFormatColor(item.format)}`}>
                              {getFormatIcon(item.format)}
                            </div>
                            <div>
                              <p className="font-medium text-foreground" data-testid="text-inventory-title">
                                {item.title}
                              </p>
                              <p className="text-sm text-muted-foreground" data-testid="text-inventory-placement">
                                {item.placement}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground capitalize" data-testid="text-format">
                              {item.format}
                            </span>
                            <span className="text-sm text-muted-foreground" data-testid="text-dimensions">
                              {item.dimensions}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 text-foreground" data-testid="text-audience">
                          {item.audienceDescription}
                        </td>
                        <td className="p-4">
                          <div className="flex items-center text-foreground">
                            <Users className="h-4 w-4 mr-1 text-muted-foreground" />
                            <span data-testid="text-impressions">
                              {item.estimatedImpressions?.toLocaleString() || 'N/A'}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="font-medium text-foreground" data-testid="text-reserve-price">
                            R{parseFloat(item.reservePrice).toLocaleString('en-ZA')}
                          </span>
                        </td>
                        <td className="p-4">
                          <Badge 
                            variant={item.isActive ? "default" : "secondary"}
                            data-testid="badge-status"
                          >
                            {item.isActive ? "Available" : "Unavailable"}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            {(user?.role === 'admin' || user?.role === 'super_admin') && <CreateAuctionDialog inventory={item} />}
                            <InventoryDetailsDialog inventory={item} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {inventory.length === 0 && (
                  <div className="text-center py-12">
                    <div className="text-muted-foreground text-lg mb-2">
                      No inventory available
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Check back later for new media placements
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
