"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { settingsManager } from '@/lib/settings/manager';
import type { AppSettings } from '@/lib/settings/types';
import { Settings, Save } from 'lucide-react';

export function AppSettingsComponent() {
  const [settings, setSettings] = useState<AppSettings>({
    baseCurrency: 'ARS',
    numberFormat: 'es-AR',
    dateFormat: 'DD/MM/YYYY',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    const loadedSettings = await settingsManager.getAppSettings();
    setSettings(loadedSettings);
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await settingsManager.updateAppSettings(settings);
      alert('Configuración guardada exitosamente');
    } catch (error) {
      console.error('Failed to save settings:', error);
      alert('Error al guardar la configuración');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            Cargando configuración...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Configuración General
        </CardTitle>
        <CardDescription>
          Moneda base, formato numérico y de fechas
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="baseCurrency">Moneda Base</Label>
          <Select
            value={settings.baseCurrency}
            onValueChange={(value) => setSettings({ ...settings, baseCurrency: value })}
          >
            <SelectTrigger id="baseCurrency">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ARS">ARS - Peso Argentino</SelectItem>
              <SelectItem value="USD">USD - Dólar Estadounidense</SelectItem>
              <SelectItem value="EUR">EUR - Euro</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Moneda principal para cálculos y visualizaciones
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="numberFormat">Formato Numérico</Label>
          <Select
            value={settings.numberFormat}
            onValueChange={(value) => setSettings({ ...settings, numberFormat: value as 'es-AR' | 'en-US' })}
          >
            <SelectTrigger id="numberFormat">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="es-AR">Español (1.234,56)</SelectItem>
              <SelectItem value="en-US">Inglés (1,234.56)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Formato para separadores de miles y decimales
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="dateFormat">Formato de Fecha</Label>
          <Select
            value={settings.dateFormat}
            onValueChange={(value) => setSettings({ ...settings, dateFormat: value as AppSettings['dateFormat'] })}
          >
            <SelectTrigger id="dateFormat">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (27/10/2025)</SelectItem>
              <SelectItem value="MM/DD/YYYY">MM/DD/YYYY (10/27/2025)</SelectItem>
              <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2025-10-27)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Formato para visualización de fechas
          </p>
        </div>

        <Button onClick={handleSave} disabled={isSaving} className="w-full">
          <Save className="h-4 w-4 mr-2" />
          {isSaving ? 'Guardando...' : 'Guardar Configuración'}
        </Button>
      </CardContent>
    </Card>
  );
}
