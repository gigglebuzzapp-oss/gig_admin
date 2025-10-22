import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { 
  Building2,
  Star,
  Target,
  Save,
  ArrowLeft,
  Upload,
  Image,
  Video,
  X
} from "lucide-react";
import { z } from "zod";

const companyStoryFormSchema = z.object({
  content: z.string().max(500, "Content too long").optional(),
  storyUrl: z.string().url().optional().or(z.literal("")),
  urlTitle: z.string().optional(),
  urlDescription: z.string().optional(),
  urlImage: z.string().url().optional().or(z.literal("")),
  companyName: z.string().min(1, "Company name is required"),
  priority: z.number().min(0).max(1000).default(100),
  targetGender: z.enum(["all", "male", "female"]).default("all"),
});

type CompanyStoryFormData = z.infer<typeof companyStoryFormSchema>;

export default function CreateCompanyStory() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedMediaUrl, setUploadedMediaUrl] = useState<string>("");

  const createStoryMutation = useMutation({
    mutationFn: async (data: CompanyStoryFormData) => {
      const formData = new FormData();
      
      // Add form fields
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== "") {
          formData.append(key, value.toString());
        }
      });
      
      // Add file if selected
      if (selectedFile) {
        formData.append('mediaFile', selectedFile);
      }
      
      const response = await fetch('/api/company-stories', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('adminToken')}`,
        },
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to create company story');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/company-stories"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      toast({ title: "Success", description: "Company story created successfully" });
      setLocation("/stories");
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message });
    },
  });

  const form = useForm<CompanyStoryFormData>({
    resolver: zodResolver(companyStoryFormSchema),
    defaultValues: {
      content: "",
      storyUrl: "",
      urlTitle: "",
      urlDescription: "",
      urlImage: "",
      companyName: "",
      priority: 100,
      targetGender: "all",
    },
  });

  const onSubmit = (data: CompanyStoryFormData) => {
    createStoryMutation.mutate(data);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/mov', 'video/avi', 'video/webm'];
      if (!allowedTypes.includes(file.type)) {
        toast({ title: "Error", description: "Please select a valid image or video file" });
        return;
      }
      
      // Validate file size (50MB limit)
      if (file.size > 50 * 1024 * 1024) {
        toast({ title: "Error", description: "File size must be less than 50MB" });
        return;
      }
      
      setSelectedFile(file);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setUploadedMediaUrl("");
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) {
      return <Image className="h-8 w-8 text-blue-500" />;
    } else if (file.type.startsWith('video/')) {
      return <Video className="h-8 w-8 text-purple-500" />;
    }
    return <Upload className="h-8 w-8 text-gray-500" />;
  };

  return (
    <AdminLayout title="Create Company Story">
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
                Create Company Story
              </h1>
              <p className="text-muted-foreground">
                Create a new company story that will appear first in the stories feed
              </p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Building2 className="h-5 w-5 text-blue-600" />
              <span>Company Story Details</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Story Content</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Enter story content (optional)..."
                          className="min-h-[120px]"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                      <p className="text-sm text-muted-foreground">
                        Content is optional. You can create a company story with just media, external links, or company name.
                      </p>
                    </FormItem>
                  )}
                />
                
                <div className="grid grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="companyName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Company Name *</FormLabel>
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

                <div className="space-y-4">
                  <h4 className="text-lg font-medium flex items-center space-x-2">
                    <Building2 className="h-5 w-5" />
                    <span>Media Content (Optional)</span>
                  </h4>
                  
                  <div className="space-y-4">
                    {!selectedFile ? (
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-gray-400 transition-colors">
                        <input
                          type="file"
                          id="mediaFile"
                          accept="image/*,video/*"
                          onChange={handleFileSelect}
                          className="hidden"
                        />
                        <label htmlFor="mediaFile" className="cursor-pointer">
                          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                          <p className="text-lg font-medium text-gray-900 mb-2">
                            Upload Media File
                          </p>
                          <p className="text-sm text-gray-500 mb-4">
                            Drag and drop or click to select an image or video
                          </p>
                          <Button type="button" variant="outline">
                            Choose File
                          </Button>
                        </label>
                        <p className="text-xs text-gray-400 mt-2">
                          Supported formats: JPG, PNG, GIF, WebP, MP4, MOV, AVI, WebM (Max 50MB)
                        </p>
                      </div>
                    ) : (
                      <div className="border border-gray-200 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {getFileIcon(selectedFile)}
                            <div>
                              <p className="font-medium text-gray-900">{selectedFile.name}</p>
                              <p className="text-sm text-gray-500">
                                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={removeSelectedFile}
                            className="text-red-600 hover:text-red-700"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-lg font-medium flex items-center space-x-2">
                    <Target className="h-5 w-5" />
                    <span>External Link (Optional)</span>
                  </h4>
                  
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

                <div className="flex justify-end space-x-4 pt-6 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation("/stories")}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createStoryMutation.isPending}
                    className="flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>
                      {createStoryMutation.isPending ? "Creating..." : "Create Company Story"}
                    </span>
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
