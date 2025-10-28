"use client";

import React from 'react';

export const dynamic = 'force-dynamic';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppSettingsComponent } from '@/components/settings/app-settings';
import { InstitutionManager } from '@/components/settings/institution-manager';
import { InstrumentRules } from '@/components/settings/instrument-rules';
import { DataBackup } from '@/components/settings/data-backup';
import { HelpSection } from '@/components/settings/help-section';
import { Settings, Building2, Filter, Database, HelpCircle } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>
          <p className="text-muted-foreground">
            Gestiona instituciones, reglas de clasificación y backup de datos
          </p>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="general" className="gap-2">
              <Settings className="h-4 w-4" />
              General
            </TabsTrigger>
            <TabsTrigger value="institutions" className="gap-2">
              <Building2 className="h-4 w-4" />
              Instituciones
            </TabsTrigger>
            <TabsTrigger value="rules" className="gap-2">
              <Filter className="h-4 w-4" />
              Reglas
            </TabsTrigger>
            <TabsTrigger value="backup" className="gap-2">
              <Database className="h-4 w-4" />
              Backup
            </TabsTrigger>
            <TabsTrigger value="help" className="gap-2">
              <HelpCircle className="h-4 w-4" />
              Ayuda
            </TabsTrigger>
          </TabsList>

          {/* General Settings */}
          <TabsContent value="general" className="space-y-6">
            <AppSettingsComponent />
          </TabsContent>

          {/* Institutions */}
          <TabsContent value="institutions" className="space-y-6">
            <InstitutionManager />
          </TabsContent>

          {/* Instrument Rules */}
          <TabsContent value="rules" className="space-y-6">
            <InstrumentRules />
          </TabsContent>

          {/* Backup & Migration */}
          <TabsContent value="backup" className="space-y-6">
            <DataBackup />
          </TabsContent>

          {/* Help & Documentation */}
          <TabsContent value="help" className="space-y-6">
            <HelpSection />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
