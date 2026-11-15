"use client";

import { Topbar } from "@/components/shell/topbar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { BookOpen, Wand2 } from "lucide-react";
import { previewToast } from "@/lib/preview-toast";
import { formSections } from "@/data/form-sections";

const THEMATIC_ASSIGNMENTS = [
  { user: "Nasrulla", theme: "Livelihoods" },
  { user: "Chaitra", theme: "Education" },
  { user: "Aravind", theme: "Conservation & Restoration" },
];

const NOTIFICATIONS = [
  { label: "Organisation registration & verification", defaultOn: true },
  { label: "Submission completed", defaultOn: true },
  { label: "Submission returned for correction", defaultOn: true },
  { label: "Reporting deadline reminders", defaultOn: true },
  { label: "Required information missing", defaultOn: false },
];

export default function SettingsPage() {
  return (
    <>
      <Topbar title="Settings" subtitle="Account, thematic assignments, notifications and form administration" />
      <div className="p-6">
        <Tabs defaultValue="profile" className="max-w-3xl">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="assignments">Thematic Assignments</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="form">Form Management</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" className="mt-4">
            <Card>
              <CardContent className="space-y-5 pt-2">
                <div className="flex items-center gap-3">
                  <Avatar className="size-12">
                    <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">VJ</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold text-foreground">Vyshak</p>
                    <Badge variant="secondary" className="mt-1">
                      Super Admin
                    </Badge>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="name">Full name</Label>
                    <Input id="name" defaultValue="Vyshak" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" defaultValue="vyshak@rainmatter.com" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="role">Role</Label>
                    <Input id="role" defaultValue="Super Admin" disabled />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="scope">Access scope</Label>
                    <Input id="scope" defaultValue="All organisations, all thematic areas" disabled />
                  </div>
                </div>
                <Button onClick={() => previewToast("Save profile")}>Save changes</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="assignments" className="mt-4">
            <Card>
              <CardContent className="space-y-3 pt-2">
                <p className="text-sm text-muted-foreground">
                  VIC Admins have administrative access restricted to their assigned thematic bucket. These assignments are configurable by a Super Admin.
                </p>
                <div className="divide-y divide-border rounded-md border border-border">
                  {THEMATIC_ASSIGNMENTS.map((a) => (
                    <div key={a.user} className="flex items-center justify-between px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-7">
                          <AvatarFallback className="bg-muted text-xs">{a.user.slice(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium text-foreground">{a.user}</span>
                      </div>
                      <Badge variant="secondary">{a.theme}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-4">
            <Card>
              <CardContent className="space-y-1 pt-2">
                {NOTIFICATIONS.map((n) => (
                  <label key={n.label} className="flex cursor-pointer items-center gap-3 border-b border-border py-3 last:border-0">
                    <Checkbox defaultChecked={n.defaultOn} />
                    <span className="text-sm text-foreground">{n.label}</span>
                  </label>
                ))}
                <Button className="mt-3" onClick={() => previewToast("Save notification preferences")}>
                  Save preferences
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="form" className="mt-4">
            <Card>
              <CardContent className="space-y-4 pt-2">
                <div className="flex items-start gap-3 rounded-md border border-dashed border-border bg-muted/30 p-4">
                  <Wand2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">Visual form builder — planned for a later phase</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      This preview build renders the Annual Report form from a versioned schema, but editing that schema through a UI isn&apos;t wired up yet. For now, schema changes go through a developer.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-md border border-border p-4">
                  <div className="flex items-center gap-3">
                    <BookOpen className="size-4 text-primary" />
                    <div>
                      <p className="text-sm font-medium text-foreground">Annual Report — FY 2025–26</p>
                      <p className="text-xs text-muted-foreground">Version 1.0 · {formSections.length} sections · published</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => previewToast("Preview form schema")}>
                    Preview
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}
