"use client";

import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Building2, Plus, Trash2, Edit2 } from 'lucide-react';
import type { Institution } from '@/types/schemas';

export function InstitutionManager() {
  const institutions = useLiveQuery(() => db.institutions.toArray(), []);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingInstitution, setEditingInstitution] = useState<Institution | null>(null);
  const [formData, setFormData] = useState({ name: '', parserKey: '' });

  const handleAdd = async () => {
    if (!formData.name || !formData.parserKey) return;

    await db.institutions.add({
      id: crypto.randomUUID(),
      name: formData.name,
      parserKey: formData.parserKey,
    });

    setFormData({ name: '', parserKey: '' });
    setIsAddDialogOpen(false);
  };

  const handleEdit = async () => {
    if (!editingInstitution || !formData.name || !formData.parserKey) return;

    await db.institutions.update(editingInstitution.id, {
      name: formData.name,
      parserKey: formData.parserKey,
    });

    setFormData({ name: '', parserKey: '' });
    setEditingInstitution(null);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta institución? Esto puede afectar los datos importados.')) {
      return;
    }

    await db.institutions.delete(id);
  };

  const openEditDialog = (institution: Institution) => {
    setEditingInstitution(institution);
    setFormData({ name: institution.name, parserKey: institution.parserKey });
  };

  const closeEditDialog = () => {
    setEditingInstitution(null);
    setFormData({ name: '', parserKey: '' });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              Instituciones
            </CardTitle>
            <CardDescription>
              Gestiona las instituciones financieras y sus parsers
            </CardDescription>
          </div>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Agregar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Agregar Institución</DialogTitle>
                <DialogDescription>
                  Configura una nueva institución financiera
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Nombre</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Ej: Banco Galicia"
                  />
                </div>
                <div>
                  <Label htmlFor="parserKey">Parser Key</Label>
                  <Input
                    id="parserKey"
                    value={formData.parserKey}
                    onChange={(e) => setFormData({ ...formData, parserKey: e.target.value })}
                    placeholder="Ej: vetacap"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Identificador único del parser para esta institución
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleAdd} disabled={!formData.name || !formData.parserKey}>
                  Agregar
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {institutions && institutions.length > 0 ? (
          <div className="space-y-2">
            {institutions.map((institution) => (
              <div
                key={institution.id}
                className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div>
                  <div className="font-medium">{institution.name}</div>
                  <div className="text-sm text-muted-foreground">
                    <Badge variant="secondary" className="text-xs">
                      {institution.parserKey}
                    </Badge>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Dialog open={editingInstitution?.id === institution.id} onOpenChange={(open) => !open && closeEditDialog()}>
                    <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(institution)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Editar Institución</DialogTitle>
                        <DialogDescription>
                          Modifica los datos de la institución
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="edit-name">Nombre</Label>
                          <Input
                            id="edit-name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label htmlFor="edit-parserKey">Parser Key</Label>
                          <Input
                            id="edit-parserKey"
                            value={formData.parserKey}
                            onChange={(e) => setFormData({ ...formData, parserKey: e.target.value })}
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={closeEditDialog}>
                          Cancelar
                        </Button>
                        <Button onClick={handleEdit} disabled={!formData.name || !formData.parserKey}>
                          Guardar
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(institution.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-muted-foreground">
            No hay instituciones configuradas
          </div>
        )}
      </CardContent>
    </Card>
  );
}
