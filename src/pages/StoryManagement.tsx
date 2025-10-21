import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/utils";
import { 
  Search, 
  Plus, 
  Eye, 
  ThumbsUp, 
  MessageCircle, 
  Calendar,
  Users,
  Building2,
  Star,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Target
} from "lucide-react";
import { z } from "zod";

const storyFormSchema = z.object({
  content: z.string().min(1, "Content is required").max(500, "Content too long"),
  mediaUrl: z.string().url().optional().or(z.literal("")),
  mediaType: z.enum(["image", "video"]).optional(),
  storyUrl: z.string().url().optional().or(z.literal("")),
  urlTitle: z.string().optional(),
  urlDescription: z.string().optional(),
  urlImage: z.string().url().optional().or(z.literal("")),
  companyName: z.string().min(1, "Company name is required"),
  priority: z.number().min(0).max(1000).default(100),
  targetGender: z.enum(["all", "male", "female"]).default("all"),
});

type StoryFormData = z.infer<typeof storyFormSchema>;

interface Story {
  id: string;
  userId: string;
  content: string;
  mediaUrl?: string;
  mediaType?: "image" | "video";
  storyUrl?: string;
  urlTitle?: string;
  urlDescription?: string;
  urlImage?: string;
  isActive: boolean;
  views: number;
  likes: number;
  comments: number;
  isCompanyStory: boolean;
  companyName?: string;
  priority: number;
  targetGender?: string;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    name: string;
    username: string;
    avatar?: string;
    gender: string;
  };
}

export default function StoryManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const { toast } = useToast();

  const { data: stories, isLoading } = useQuery({
    queryKey: ["/api/v1/app/stories", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/v1/app/stories?search=${encodeURIComponent(searchQuery)}` : "/api/v1/app/stories";
      const token = localStorage.getItem("token");
      const response = await fetch(url, { 
        credentials: "include",
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });
      if (!response.ok) throw new Error("Failed to fetch stories");
      return response.json();
    },
  });

  const { data: companyStories } = useQuery({
    queryKey: ["/api/v1/app/admin/company-stories"],
    queryFn: async () => {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/v1/app/admin/company-stories", { 
        credentials: "include",
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });
      if (!response.ok) throw new Error("Failed to fetch company stories");
      return response.json();
    },
  });

  const createStoryMutation = useMutation({
    mutationFn: async (data: StoryFormData) => {
      const token = localStorage.getItem("token");
      const response = await fetch("/api/v1/app/admin/company-stories", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: "include",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create story");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v1/app/admin/company-stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/app/stories"] });
      toast({ title: "Success", description: "Company story created successfully" });
      setIsCreateDialogOpen(false);
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: async ({ storyId, priority }: { storyId: string; priority: number }) => {
      const token = localStorage.getItem("token");
      const response = await fetch(`/api/v1/app/admin/stories/${storyId}/priority`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: "include",
        body: JSON.stringify({ priority }),
      });
      if (!response.ok) throw new Error("Failed to update priority");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/v1/app/admin/company-stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/v1/app/stories"] });
      toast({ title: "Success", description: "Story priority updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const form = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      content: "",
      mediaUrl: "",
      mediaType: "image",
      storyUrl: "",
      urlTitle: "",
      urlDescription: "",
      urlImage: "",
      companyName: "",
      priority: 100,
      targetGender: "all",
    },
  });

  const editForm = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      content: "",
      mediaUrl: "",
      mediaType: "image",
      storyUrl: "",
      urlTitle: "",
      urlDescription: "",
      urlImage: "",
      companyName: "",
      priority: 100,
      targetGender: "all",
    },
  });

  const onSubmit = (data: StoryFormData) => {
    createStoryMutation.mutate(data);
  };

  const onEditSubmit = (data: StoryFormData) => {
    if (selectedStory) {
      updatePriorityMutation.mutate({ 
        storyId: selectedStory.id, 
        priority: data.priority 
      });
      setIsEditDialogOpen(false);
    }
  };

  const handleEditStory = (story: Story) => {
    setSelectedStory(story);
    editForm.reset({
      content: story.content,
      mediaUrl: story.mediaUrl || "",
      mediaType: story.mediaType || "image",
      storyUrl: story.storyUrl || "",
      urlTitle: story.urlTitle || "",
      urlDescription: story.urlDescription || "",
      urlImage: story.urlImage || "",
      companyName: story.companyName || "",
      priority: story.priority,
      targetGender: (story.targetGender as 'all' | 'male' | 'female') || "all",
    });
    setIsEditDialogOpen(true);
  };

  const filteredStories = stories?.stories?.filter((story: Story) => {
    if (activeTab === "company") return story.isCompanyStory;
    if (activeTab === "user") return !story.isCompanyStory;
    return true;
  }) || [];

  const getGenderBadgeColor = (gender: string) => {
    switch (gender) {
      case "male": return "bg-blue-100 text-blue-800";
      case "female": return "bg-pink-100 text-pink-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const getPriorityBadgeColor = (priority: number) => {
    if (priority >= 200) return "bg-red-100 text-red-800";
    if (priority >= 100) return "bg-yellow-100 text-yellow-800";
    return "bg-green-100 text-green-800";
  };

  return (
    <AdminLayout title="Story Management">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Story Management</h1>
            <p className="text-muted-foreground">
              Manage user stories and create company stories
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Create Company Story
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Create Company Story</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Story Content</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter story content..."
                            className="min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="companyName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter company name..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority (0-1000)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              max="1000"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="targetGender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Gender</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select target gender" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">All Users</SelectItem>
                            <SelectItem value="male">Male Users</SelectItem>
                            <SelectItem value="female">Female Users</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="mediaUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Media URL (Optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="https://example.com/image.jpg" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="mediaType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Media Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select media type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="image">Image</SelectItem>
                            <SelectItem value="video">Video</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">External Link (Optional)</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="storyUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Link URL</FormLabel>
                            <FormControl>
                              <Input placeholder="https://example.com" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="urlTitle"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Link Title</FormLabel>
                            <FormControl>
                              <Input placeholder="Link title..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="urlDescription"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Link Description</FormLabel>
                          <FormControl>
                            <Textarea placeholder="Link description..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="urlImage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Link Preview Image</FormLabel>
                          <FormControl>
                            <Input placeholder="https://example.com/preview.jpg" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex justify-end space-x-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createStoryMutation.isPending}>
                      {createStoryMutation.isPending ? "Creating..." : "Create Story"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Stories</CardTitle>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search stories..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 w-64"
                  />
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="all">All Stories</TabsTrigger>
                <TabsTrigger value="company">Company Stories</TabsTrigger>
                <TabsTrigger value="user">User Stories</TabsTrigger>
              </TabsList>
              
              <TabsContent value={activeTab} className="mt-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Story</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Stats</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          Loading stories...
                        </TableCell>
                      </TableRow>
                    ) : filteredStories.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center py-8">
                          No stories found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredStories.map((story: Story) => (
                        <TableRow key={story.id}>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-medium line-clamp-2">{story.content}</p>
                              {story.companyName && (
                                <div className="flex items-center space-x-1">
                                  <Building2 className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">
                                    {story.companyName}
                                  </span>
                                </div>
                              )}
                              {story.user && (
                                <div className="flex items-center space-x-1">
                                  <Users className="h-3 w-3 text-muted-foreground" />
                                  <span className="text-xs text-muted-foreground">
                                    {story.user.name} (@{story.user.username})
                                  </span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={story.isCompanyStory ? "default" : "secondary"}>
                              {story.isCompanyStory ? (
                                <>
                                  <Building2 className="mr-1 h-3 w-3" />
                                  Company
                                </>
                              ) : (
                                <>
                                  <Users className="mr-1 h-3 w-3" />
                                  User
                                </>
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {story.targetGender && story.targetGender !== "all" && (
                              <Badge className={getGenderBadgeColor(story.targetGender)}>
                                <Target className="mr-1 h-3 w-3" />
                                {story.targetGender}
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge className={getPriorityBadgeColor(story.priority)}>
                              <Star className="mr-1 h-3 w-3" />
                              {story.priority}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                              <div className="flex items-center space-x-1">
                                <Eye className="h-3 w-3" />
                                <span>{story.views}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <ThumbsUp className="h-3 w-3" />
                                <span>{story.likes}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <MessageCircle className="h-3 w-3" />
                                <span>{story.comments}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-1 text-sm text-muted-foreground">
                              <Calendar className="h-3 w-3" />
                              <span>{formatRelativeTime(story.createdAt)}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {story.isCompanyStory && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditStory(story)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Edit Story Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Story Priority</DialogTitle>
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="priority"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Priority (0-1000)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="0"
                          max="1000"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updatePriorityMutation.isPending}>
                    {updatePriorityMutation.isPending ? "Updating..." : "Update Priority"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
