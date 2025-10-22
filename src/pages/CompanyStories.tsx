import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { formatRelativeTime } from "@/lib/utils";
import { useLocation } from "wouter";
import { 
  Search, 
  Eye, 
  ThumbsUp, 
  Calendar,
  Building2,
  Star,
  Edit,
  CheckCircle,
  XCircle,
  Target,
  ArrowLeft,
  Plus
} from "lucide-react";
import { z } from "zod";

const storyFormSchema = z.object({
  priority: z.number().min(0).max(1000).default(100),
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
}

export default function CompanyStories() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const { toast } = useToast();

  const { data: companyStories, isLoading } = useQuery({
    queryKey: ["/api/company-stories", searchQuery],
    queryFn: async () => {
      const url = searchQuery ? `/api/company-stories?search=${encodeURIComponent(searchQuery)}` : "/api/company-stories";
      const response = await apiRequest("GET", url);
      const result = await response.json();
      console.log('🔍 Company Stories API response:', result);
      return result;
    },
  });

  const updatePriorityMutation = useMutation({
    mutationFn: async ({ storyId, priority }: { storyId: string; priority: number }) => {
      const response = await apiRequest("PUT", `/api/company-stories/${storyId}/priority`, { priority });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-stories"] });
      toast({ title: "Success", description: "Story priority updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const toggleStoryStatusMutation = useMutation({
    mutationFn: async ({ storyId, isActive }: { storyId: string; isActive: boolean }) => {
      const response = await apiRequest("PUT", `/api/company-stories/${storyId}/toggle-status`, { isActive });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-stories"] });
      toast({ title: "Success", description: "Story status updated successfully" });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const editForm = useForm<StoryFormData>({
    resolver: zodResolver(storyFormSchema),
    defaultValues: {
      priority: 100,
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
      priority: story.priority,
    });
    setIsEditDialogOpen(true);
  };

  const handleToggleStoryStatus = (story: Story) => {
    toggleStoryStatusMutation.mutate({
      storyId: story.id,
      isActive: !story.isActive
    });
  };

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

  const filteredStories = companyStories?.stories?.filter((story: Story) => {
    if (!searchQuery) return true;
    return story.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
           story.companyName?.toLowerCase().includes(searchQuery.toLowerCase());
  }) || [];

  return (
    <AdminLayout title="Company Stories">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              onClick={() => setLocation("/stories")}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Stories</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold flex items-center">
                <Building2 className="mr-3 h-8 w-8 text-blue-600" />
                Company Stories
              </h1>
              <p className="text-muted-foreground">
                Manage all company stories and their status
              </p>
            </div>
          </div>
          <Button onClick={() => setLocation('/create-company-story')}>
            <Plus className="mr-2 h-4 w-4" />
            Create New Story
          </Button>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center space-x-2">
                <Building2 className="h-5 w-5 text-blue-600" />
                <span>All Company Stories</span>
              </CardTitle>
              <div className="flex items-center space-x-2">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search company stories..."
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
                  <TableHead>Company</TableHead>
                  <TableHead>Content</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Target</TableHead>
                  <TableHead>Stats</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      Loading company stories...
                    </TableCell>
                  </TableRow>
                ) : filteredStories.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      No company stories found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredStories.map((story: Story) => (
                    <TableRow key={story.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Building2 className="h-4 w-4 text-blue-600" />
                          <span className="font-medium">{story.companyName}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="line-clamp-2 max-w-xs">{story.content}</p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={story.isActive ? "default" : "secondary"}>
                          {story.isActive ? (
                            <>
                              <CheckCircle className="mr-1 h-3 w-3" />
                              Active
                            </>
                          ) : (
                            <>
                              <XCircle className="mr-1 h-3 w-3" />
                              Inactive
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className={getPriorityBadgeColor(story.priority)}>
                          <Star className="mr-1 h-3 w-3" />
                          {story.priority}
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
                        <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <Eye className="h-3 w-3" />
                            <span>{story.views}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <ThumbsUp className="h-3 w-3" />
                            <span>{story.likes}</span>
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
                            onClick={() => handleEditStory(story)}
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleStoryStatus(story)}
                            className={story.isActive ? "text-red-600 hover:text-red-700" : "text-green-600 hover:text-green-700"}
                            disabled={toggleStoryStatusMutation.isPending}
                          >
                            {story.isActive ? (
                              <XCircle className="h-3 w-3" />
                            ) : (
                              <CheckCircle className="h-3 w-3" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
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
