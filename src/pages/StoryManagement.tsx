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
  Target,
  Clock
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
  approvalStatus?: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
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
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const { toast } = useToast();

  // Debug modal state
  console.log('🔍 Modal state:', { isViewDialogOpen, selectedStory: selectedStory?.id });

  const { data: stories, isLoading } = useQuery({
    queryKey: ["/api/stories", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/stories?search=${encodeURIComponent(searchQuery)}` : "/api/stories";
      const response = await apiRequest("GET", url);
      const data = await response.json();
      console.log('🔍 Stories API response:', data);
      return data;
    },
  });

  const { data: companyStories } = useQuery({
    queryKey: ["/api/company-stories"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/company-stories");
      const data = await response.json();
      console.log('🔍 Company Stories API response:', data);
      return data;
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: async ({ storyId, priority }: { storyId: string; priority: number }) => {
      return apiRequest("PUT", `/api/stories/${storyId}/priority`, { priority });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      toast({ title: "Success", description: "Story priority updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const approveStoryMutation = useMutation({
    mutationFn: async (storyId: string) => {
      return apiRequest("POST", `/api/stories/${storyId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      toast({ title: "Success", description: "Story approved successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const rejectStoryMutation = useMutation({
    mutationFn: async ({ storyId, reason }: { storyId: string; reason: string }) => {
      return apiRequest("POST", `/api/stories/${storyId}/reject`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      toast({ title: "Success", description: "Story rejected successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const toggleStoryStatusMutation = useMutation({
    mutationFn: async ({ storyId, isActive }: { storyId: string; isActive: boolean }) => {
      return apiRequest("PUT", `/api/stories/${storyId}/toggle-status`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      toast({ title: "Success", description: "Story status updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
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

  const handleViewStory = (story: Story) => {
    console.log('🔍 Opening story modal for:', story.id);
    console.log('📋 Story data:', story);
    setSelectedStory(story);
    setIsViewDialogOpen(true);
    console.log('✅ Modal state set - isViewDialogOpen should be true');
  };

  const handleApproveStory = (story: Story) => {
    approveStoryMutation.mutate(story.id);
  };

  const handleRejectStory = (story: Story) => {
    setSelectedStory(story);
    setRejectReason("");
    setIsRejectDialogOpen(true);
  };

  const handleRejectConfirm = () => {
    if (selectedStory && rejectReason.trim()) {
      rejectStoryMutation.mutate({ 
        storyId: selectedStory.id, 
        reason: rejectReason.trim() 
      });
      setIsRejectDialogOpen(false);
    }
  };

  const handleToggleStoryStatus = (story: Story) => {
    toggleStoryStatusMutation.mutate({
      storyId: story.id,
      isActive: !story.isActive
    });
  };

  const filteredStories = stories?.stories || [];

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
              Manage user stories and approve/reject them
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button onClick={() => window.location.href = '/company-stories'}>
              <Building2 className="mr-2 h-4 w-4" />
              Company Stories
            </Button>
            <Button onClick={() => window.location.href = '/create-company-story'}>
              <Plus className="mr-2 h-4 w-4" />
              Create Company Story
            </Button>
            <Button 
              onClick={() => {
                console.log('🧪 Test modal button clicked');
                alert('Test button clicked - modal should open');
                setIsViewDialogOpen(true);
                setSelectedStory({
                  id: 'test',
                  userId: 'test-user',
                  content: 'This is a test story content',
                  isActive: true,
                  views: 10,
                  likes: 5,
                  comments: 2,
                  isCompanyStory: false,
                  priority: 100,
                  expiresAt: new Date().toISOString(),
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                } as Story);
              }}
              variant="outline"
            >
              Test Modal
            </Button>
          </div>
        </div>


        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Story Management</CardTitle>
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
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Story</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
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
                        <TableCell colSpan={8} className="text-center py-8">
                          Loading stories...
                        </TableCell>
                      </TableRow>
                    ) : filteredStories.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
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
                            {!story.isCompanyStory && (
                              <Badge 
                                variant={
                                  story.approvalStatus === 'approved' ? 'default' : 
                                  story.approvalStatus === 'rejected' ? 'destructive' : 
                                  'secondary'
                                }
                              >
                                {story.approvalStatus === 'approved' ? (
                                  <>
                                    <CheckCircle className="mr-1 h-3 w-3" />
                                    Approved
                                  </>
                                ) : story.approvalStatus === 'rejected' ? (
                                  <>
                                    <XCircle className="mr-1 h-3 w-3" />
                                    Rejected
                                  </>
                                ) : (
                                  <>
                                    <Clock className="mr-1 h-3 w-3" />
                                    {story.approvalStatus ? 'Pending' : 'Legacy (Needs Migration)'}
                                  </>
                                )}
                              </Badge>
                            )}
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
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  console.log('🔍 View button clicked for story:', story.id);
                                  handleViewStory(story);
                                }}
                                className="text-blue-600 hover:text-blue-700"
                                type="button"
                              >
                                <Eye className="h-3 w-3" />
                              </Button>
                              {story.isCompanyStory ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditStory(story)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                              ) : (
                                <>
                                  {(story.approvalStatus !== 'approved' && story.approvalStatus !== 'rejected') && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleApproveStory(story)}
                                      disabled={approveStoryMutation.isPending}
                                      className="text-green-600 hover:text-green-700"
                                    >
                                      <CheckCircle className="h-3 w-3" />
                                    </Button>
                                  )}
                                  {(story.approvalStatus !== 'approved' && story.approvalStatus !== 'rejected') && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleRejectStory(story)}
                                      disabled={rejectStoryMutation.isPending}
                                      className="text-red-600 hover:text-red-700"
                                    >
                                      <XCircle className="h-3 w-3" />
                                    </Button>
                                  )}
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
          </CardContent>
        </Card>

        {/* View Story Dialog - Simplified */}
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>View Story</DialogTitle>
            </DialogHeader>
            
            {selectedStory && (
              <div style={{ padding: '20px', backgroundColor: '#f9f9f9', borderRadius: '8px' }}>
                <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Story Content:</h3>
                <p style={{ marginBottom: '20px', padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                  {selectedStory.content || 'No content available'}
                </p>
                
                {/* Media Section */}
                {selectedStory.mediaUrl && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Media:</h3>
                    <div style={{ textAlign: 'center', padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                      {selectedStory.mediaType === 'image' ? (
                        <div>
                          <img 
                            src={selectedStory.mediaUrl} 
                            alt="Story media" 
                            style={{ 
                              maxWidth: '100%', 
                              maxHeight: '300px', 
                              borderRadius: '4px',
                              objectFit: 'contain'
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling.style.display = 'block';
                            }}
                          />
                          <div style={{ display: 'none', padding: '20px', backgroundColor: '#f0f0f0', borderRadius: '4px' }}>
                            <p style={{ color: '#666', marginBottom: '10px' }}>❌ Failed to load image</p>
                            <p style={{ color: '#999', fontSize: '12px', marginBottom: '5px' }}>URL: {selectedStory.mediaUrl}</p>
                            <p style={{ color: '#999', fontSize: '12px' }}>This might be a placeholder URL or the image is not accessible.</p>
                          </div>
                        </div>
                      ) : selectedStory.mediaType === 'video' ? (
                        <div>
                          <video 
                            src={selectedStory.mediaUrl} 
                            controls 
                            style={{ 
                              maxWidth: '100%', 
                              maxHeight: '300px', 
                              borderRadius: '4px'
                            }}
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.nextElementSibling.style.display = 'block';
                            }}
                          />
                          <div style={{ display: 'none', padding: '20px', backgroundColor: '#f0f0f0', borderRadius: '4px' }}>
                            <p style={{ color: '#666', marginBottom: '10px' }}>❌ Failed to load video</p>
                            <p style={{ color: '#999', fontSize: '12px', marginBottom: '5px' }}>URL: {selectedStory.mediaUrl}</p>
                            <p style={{ color: '#999', fontSize: '12px' }}>This might be a placeholder URL or the video is not accessible.</p>
                          </div>
                        </div>
                      ) : (
                        <div style={{ padding: '20px', backgroundColor: '#f0f0f0', borderRadius: '4px' }}>
                          <p style={{ color: '#666' }}>Media type not supported: {selectedStory.mediaType}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {/* Story URL */}
                {selectedStory.storyUrl && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Link:</h3>
                    <div style={{ padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                      {selectedStory.urlImage && (
                        <img 
                          src={selectedStory.urlImage} 
                          alt="Link preview" 
                          style={{ 
                            width: '100%', 
                            height: '120px', 
                            objectFit: 'cover', 
                            borderRadius: '4px', 
                            marginBottom: '10px' 
                          }}
                        />
                      )}
                      <a 
                        href={selectedStory.storyUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        style={{ color: '#2563eb', textDecoration: 'underline', wordBreak: 'break-all' }}
                      >
                        {selectedStory.urlTitle || selectedStory.storyUrl}
                      </a>
                      {selectedStory.urlDescription && (
                        <p style={{ marginTop: '5px', fontSize: '14px', color: '#666' }}>
                          {selectedStory.urlDescription}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                
                <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Story Details:</h3>
                <div style={{ marginBottom: '20px', padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                  <p><strong>Type:</strong> {selectedStory.isCompanyStory ? 'Company' : 'User'}</p>
                  <p><strong>Status:</strong> {selectedStory.approvalStatus || 'Legacy'}</p>
                  <p><strong>Views:</strong> {selectedStory.views || 0}</p>
                  <p><strong>Likes:</strong> {selectedStory.likes || 0}</p>
                  <p><strong>Comments:</strong> {selectedStory.comments || 0}</p>
                  <p><strong>Priority:</strong> {selectedStory.priority || 0}</p>
                  <p><strong>Created:</strong> {selectedStory.createdAt ? new Date(selectedStory.createdAt).toLocaleString() : 'Unknown'}</p>
                  <p><strong>Expires:</strong> {selectedStory.expiresAt ? new Date(selectedStory.expiresAt).toLocaleString() : 'Unknown'}</p>
                </div>
                
                {/* User Information */}
                {selectedStory.user ? (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>User Information:</h3>
                    <div style={{ padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                      <p><strong>Name:</strong> {selectedStory.user.name || 'Unknown'}</p>
                      <p><strong>Username:</strong> @{selectedStory.user.username || 'unknown'}</p>
                      <p><strong>Gender:</strong> {selectedStory.user.gender || 'Unknown'}</p>
                    </div>
                  </div>
                ) : !selectedStory.isCompanyStory ? (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>User Information:</h3>
                    <div style={{ padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                      <p style={{ color: '#666' }}>User information not available</p>
                      <p style={{ fontSize: '12px', color: '#999' }}>User ID: {selectedStory.userId}</p>
                    </div>
                  </div>
                ) : null}
                
                {/* Company Information */}
                {selectedStory.companyName && (
                  <div style={{ marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '10px', fontWeight: 'bold' }}>Company Information:</h3>
                    <div style={{ padding: '10px', backgroundColor: 'white', borderRadius: '4px' }}>
                      <p><strong>Company:</strong> {selectedStory.companyName}</p>
                    </div>
                  </div>
                )}
                
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
                  <Button
                    variant="outline"
                    onClick={() => setIsViewDialogOpen(false)}
                  >
                    Close
                  </Button>
                  {!selectedStory.isCompanyStory && (selectedStory.approvalStatus !== 'approved' && selectedStory.approvalStatus !== 'rejected') && (
                    <>
                      <Button
                        onClick={() => {
                          handleApproveStory(selectedStory);
                          setIsViewDialogOpen(false);
                        }}
                        disabled={approveStoryMutation.isPending}
                        style={{ backgroundColor: '#10b981', color: 'white' }}
                      >
                        Approve
                      </Button>
                      <Button
                        onClick={() => {
                          handleRejectStory(selectedStory);
                          setIsViewDialogOpen(false);
                        }}
                        disabled={rejectStoryMutation.isPending}
                        style={{ backgroundColor: '#ef4444', color: 'white' }}
                      >
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
            
            {!selectedStory && (
              <div style={{ padding: '20px', textAlign: 'center' }}>
                <p>No story selected</p>
              </div>
            )}
          </DialogContent>
        </Dialog>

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

        {/* Reject Story Dialog */}
        <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Story</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Rejection Reason</label>
                <Textarea
                  placeholder="Enter reason for rejection..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsRejectDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  onClick={handleRejectConfirm}
                  disabled={rejectStoryMutation.isPending || !rejectReason.trim()}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {rejectStoryMutation.isPending ? "Rejecting..." : "Reject Story"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
