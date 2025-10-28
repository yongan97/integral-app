"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { settingsManager } from '@/lib/settings/manager';
import type { InstrumentRule } from '@/lib/settings/types';
import { InstrumentCategorySchema, type InstrumentCategory } from '@/types/schemas';
import { Filter, Plus, Trash2, RefreshCw } from 'lucide-react';

const CATEGORY_LABELS: Record<InstrumentCategory, string> = {
  BONO: 'Bonos',
  ACCION: 'Acciones',
  CEDEAR: 'CEDEARs',
  FONDO: 'Fondos',
  ON: 'Obligaciones Negociables',
  CASH: 'Efectivo',
  OTRO: 'Otros',
};

export function InstrumentRules() {
  const [rules, setRules] = useState<InstrumentRule[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    pattern: '',
    category: 'ACCION' as InstrumentCategory,
    name: '',
  });
  const [isLoading, setIsLoading] = useState(true);

  const loadRules = async () => {
    setIsLoading(true);
    const loadedRules = await settingsManager.getInstrumentRules();
    setRules(loadedRules);
    setIsLoading(false);
  };

  useEffect(() => {
    loadRules();
  }, []);

  const handleAdd = async () => {
    if (!formData.pattern || !formData.category) return;

    await settingsManager.addInstrumentRule({
      pattern: formData.pattern,
      category: formData.category,
      name: formData.name || undefined,
      source: 'user',
    });

    setFormData({ pattern: '', category: 'ACCION', name: '' });
    setIsAddDialogOpen(false);
    await loadRules();
  };

  const handleDelete = async (ruleId: string) => {
    if (!confirm('¿Estás seguro de eliminar esta regla?')) {
      return;
    }

    await settingsManager.deleteInstrumentRule(ruleId);
    await loadRules();
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Reglas de Instrumentos
            </CardTitle>
            <CardDescription>
              Mapea patrones de tickers a categorías automáticamente
            </CardDescription>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={loadRules}>
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Agregar Regla</DialogTitle>
                  <DialogDescription>
                    Define un patrón para clasificar instrumentos automáticamente
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="pattern">Patrón (Ticker o Regex)</Label>
                    <Input
                      id="pattern"
                      value={formData.pattern}
                      onChange={(e) => setFormData({ ...formData, pattern: e.target.value })}
                      placeholder="Ej: AAPL, AL30, ^GD.*"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Usa regex para patrones complejos (ej: ^AL.* para todos los AL)
                    </p>
                  </div>
                  <div>
                    <Label htmlFor="category">Categoría</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) => setFormData({ ...formData, category: value as InstrumentCategory })}
                    >
                      <SelectTrigger id="category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {InstrumentCategorySchema.options.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {CATEGORY_LABELS[cat]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="name">Nombre (Opcional)</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Normalizar nombre del instrumento"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Si se define, renombrará el instrumento al importar
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleAdd} disabled={!formData.pattern || !formData.category}>
                    Agregar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">
            Cargando reglas...
          </div>
        ) : rules.length > 0 ? (
          <div className="space-y-2">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                      {rule.pattern}
                    </code>
                    <span className="text-muted-foreground">→</span>
                    <Badge variant="secondary">{CATEGORY_LABELS[rule.category]}</Badge>
                  </div>
                  {rule.name && (
                    <div className="text-sm text-muted-foreground mt-1">
                      Renombrar a: <span className="font-medium">{rule.name}</span>
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground mt-1">
                    {rule.source === 'user' ? 'Usuario' : 'Sistema'} • {new Date(rule.createdAt).toLocaleDateString('es-AR')}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(rule.id)}
                  disabled={rule.source === 'system'}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No hay reglas configuradas
          </div>
        )}
      </CardContent>
    </Card>
  );
}
