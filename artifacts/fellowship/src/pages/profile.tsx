import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function ProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    address: "",
    emp_id: "",
    email: "",
    role: "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("fellowship_token");
      try {
        const res = await fetch("http://localhost:8000/api/users/me", {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setProfile({
            name: data.name || "",
            phone: data.phone || "",
            address: data.address || "",
            emp_id: data.emp_id || "",
            email: data.email || "",
            role: data.role || "",
          });
        }
      } catch (e) {
        toast({ variant: "destructive", title: "Failed to load profile" });
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [toast]);

  const handleSave = async () => {
    setSaving(true);
    const token = localStorage.getItem("fellowship_token");
    try {
      const res = await fetch("http://localhost:8000/api/users/me", {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          address: profile.address,
          emp_id: profile.emp_id,
        })
      });
      if (res.ok) {
        toast({ title: "Profile updated successfully" });
      } else {
        toast({ variant: "destructive", title: "Failed to update profile" });
      }
    } catch (e) {
      toast({ variant: "destructive", title: "Error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8">Loading profile...</div>;

  return (
    <div className="max-w-2xl mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>My Profile</CardTitle>
          <CardDescription>Update your personal and employment details here.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Email (Read-only)</Label>
              <Input value={profile.email} disabled />
            </div>
            <div className="space-y-2">
              <Label>Role (Read-only)</Label>
              <Input value={profile.role} disabled className="capitalize" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input 
              value={profile.name} 
              onChange={e => setProfile({...profile, name: e.target.value})} 
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Phone Number</Label>
              <Input 
                value={profile.phone} 
                onChange={e => setProfile({...profile, phone: e.target.value})} 
                placeholder="+91..."
              />
            </div>
            <div className="space-y-2">
              <Label>Employee ID</Label>
              <Input 
                value={profile.emp_id} 
                onChange={e => setProfile({...profile, emp_id: e.target.value})} 
                placeholder="EMP123"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Address</Label>
            <Input 
              value={profile.address} 
              onChange={e => setProfile({...profile, address: e.target.value})} 
              placeholder="Full address"
            />
          </div>
          
          <div className="flex justify-end pt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
