import { prevenirNouveauContenu } from '@/lib/notifNouveauContenu';
import { useState, useCallback, useEffect, useRef } from 'react';
import { DraftDot } from '@/components/shared/DraftDot';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useCreationDraft, useEditDraft, useEditDraftResume } from '@/hooks/useCreationDraft';
import { editDraftKey } from '@/lib/pendingDrafts';
import { DraftRestoredBanner } from '@/components/shared/DraftRestoredBanner';
import { moveToTrash, trashThenDelete } from '@/lib/trash';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CLE_ONGLET_DEFAUT, useOngletsInvocations } from '@/components/invocations/OngletsInvocations';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  Plus, Pencil, Trash2, Upload, Loader2, Video, FileText, Volume2, Image as ImageIcon, File,
  Sun, Moon, CloudMoon, Home, Church, Plane, Shirt, Bath, UtensilsCrossed, CloudRain, Heart, BedDouble, Droplets, PawPrint, Activity, Hand, BookOpen, ArrowLeft,
} from 'lucide-react';
import ConfirmDeleteDialog from '@/components/ui/confirm-delete-dialog';
import ValiderPourEleve from './ValiderPourEleve';
import { SortableCardList, withResequencedOrder } from '@/components/shared/SortableCardList';
import { compressDocument } from '@/lib/compressImage';
import { errorMessage } from '@/lib/utils';
import type { Tables } from '@/integrations/supabase/types';

const getDefaultIcon = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('matin')) return Sun;
  if (t.includes('soir')) return Moon;
  if (t.includes('nuit')) return CloudMoon;
  if (t.includes('maison')) return Home;
  if (t.includes('mosquée') || t.includes('mosque')) return Church;
  if (t.includes('voyage')) return Plane;
  if (t.includes('habit')) return Shirt;
  if (t.includes('toilet')) return Bath;
  if (t.includes('nourriture') || t.includes('repas')) return UtensilsCrossed;
  if (t.includes('pluie')) return CloudRain;
  if (t.includes('mariage')) return Heart;
  if (t.includes('sommeil') || t.includes('dormir')) return BedDouble;
  if (t.includes('ablutions')) return Droplets;
  if (t.includes('animal')) return PawPrint;
  if (t.includes('maladie')) return Activity;
  if (t.includes('décès') || t.includes('mort')) return Hand;
  return BookOpen;
};

interface Props {
  onBack: () => void;
}

const AdminInvocationManager = ({ onBack }: Props) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Dialog states
  const [editingInvocation, setEditingInvocation] = useState<Tables<'invocations'> | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [contentDialogInvId, setContentDialogInvId] = useState<number | null>(null);
  const [deleteInvId, setDeleteInvId] = useState<number | null>(null);
  const [deleteContentId, setDeleteContentId] = useState<string | null>(null);

  // Upload states
  const [isUploading, setIsUploading] = useState(false);
  const [uploadingInvId, setUploadingInvId] = useState<number | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Form fields
  const [formTitle, setFormTitle] = useState('');
  const [formTitleAr, setFormTitleAr] = useState('');
  const [formContentAr, setFormContentAr] = useState('');
  const [formContentFr, setFormContentFr] = useState('');
  const [formCategory, setFormCategory] = useState('quotidienne');
  // 🤲 Onglet de l'invocation (10/12) — vide = Quotidien
  const { data: onglets = [] } = useOngletsInvocations();
  const [formOnglet, setFormOnglet] = useState('');
  // Arrivée depuis « + Ajouter une invocation dans … » de la carte : formulaire ouvert sur cet onglet
  const [demandeOuverture] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('nouvelle') === '1' ? (p.get('onglet') ?? '') : null;
  });
  const draft = useCreationDraft('dinislam_invocation', {
    active: formOpen && !editingInvocation,
    value: { title: formTitle, titleAr: formTitleAr, contentAr: formContentAr, contentFr: formContentFr, category: formCategory, onglet: formOnglet },
    isEmpty: (v) => !v.title.trim() && !v.titleAr.trim() && !v.contentAr.trim() && !v.contentFr.trim(),
    restore: (v) => {
      setEditingInvocation(null); setFormTitle(v.title); setFormTitleAr(v.titleAr); setFormContentAr(v.contentAr);
      setFormContentFr(v.contentFr); setFormCategory(v.category); setFormOnglet(v.onglet ?? ''); setFormOpen(true);
    },
  });
  // Modification pas enregistrée d'une invocation : gardée comme brouillon (2026-10-19)
  const editDraft = useEditDraft('dinislam_invocation', editingInvocation?.id, {
    active: formOpen,
    value: { title: formTitle, titleAr: formTitleAr, contentAr: formContentAr, contentFr: formContentFr, category: formCategory, onglet: formOnglet },
    original: editingInvocation && {
      title: editingInvocation.title_french || '', titleAr: editingInvocation.title_arabic || '', contentAr: editingInvocation.content_arabic || '',
      contentFr: editingInvocation.content_french || '', category: editingInvocation.category || 'quotidienne',
      onglet: (editingInvocation as { onglet_id?: string | null }).onglet_id ?? '',
    },
    restore: (v) => { setFormTitle(v.title); setFormTitleAr(v.titleAr); setFormContentAr(v.contentAr); setFormContentFr(v.contentFr); setFormCategory(v.category); setFormOnglet(v.onglet ?? ''); },
  });

  const { data: invocations = [], isLoading } = useQuery({
    queryKey: ['admin-invocations-full'],
    queryFn: async () => {
      const { data, error } = await supabase.from('invocations').select('*').order('display_order');
      if (error) throw error;
      return data || [];
    },
  });

  // ✅ Élèves pour « Valider des invocations pour un élève » (2026-11-18)
  const { data: eleves = [] } = useQuery({
    queryKey: ['admin-profiles-invocations'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('user_id, full_name, email').order('full_name', { ascending: true });
      if (error) throw error;
      return data || [];
    },
  });

  const { data: contents = [] } = useQuery({
    queryKey: ['admin-invocation-contents-full'],
    queryFn: async () => {
      const { data, error } = await supabase.from('invocation_content').select('*').order('display_order');
      if (error) throw error;
      return data || [];
    },
  });

  // CRUD mutations
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!formTitle.trim()) throw new Error('Le titre est requis');
      const payload = {
        title_french: formTitle,
        title_arabic: formTitleAr,
        content_arabic: formContentAr,
        content_french: formContentFr,
        category: formCategory,
        onglet_id: formOnglet || onglets.find((o) => o.cle === CLE_ONGLET_DEFAUT)?.id || null,
      };
      if (editingInvocation) {
        const { error } = await supabase.from('invocations').update(payload).eq('id', editingInvocation.id);
        if (error) throw error;
      } else {
        const maxOrder = invocations.reduce((max: number, inv) => Math.max(max, inv.display_order ?? 0), -1);
        const { error } = await supabase.from('invocations').insert({ ...payload, display_order: maxOrder + 1 });
        if (error) throw error;
        void prevenirNouveauContenu({ carte: { chemin: '/invocations' }, quoi: `Une nouvelle invocation : ${formTitle.trim()}`, url: '/invocations' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-invocations-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocations-list'] });
      queryClient.invalidateQueries({ queryKey: ['invocation-onglets'] });
      toast.success(editingInvocation ? 'Invocation modifiée ✅' : 'Invocation ajoutée ✅');
      if (editingInvocation) editDraft.done(); else draft.done();
      setFormOpen(false);
      setEditingInvocation(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const inv = invocations.find((i) => i.id === id);
      // Corbeille d'abord : si l'envoi en corbeille échoue, rien n'est supprimé
      if (inv && user?.id) {
        const ok = await moveToTrash(user.id, 'invocation', String(id), inv.title_french || inv.title_arabic || 'Invocation', inv);
        if (!ok) throw new Error('Mise en corbeille impossible — rien n\'a été supprimé');
      }
      const { error } = await supabase.from('invocations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-invocations-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocations-list'] });
      toast.success('Invocation supprimée');
      setDeleteInvId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const reorderMutation = useMutation({
    mutationFn: async (newList: Tables<'invocations'>[]) => {
      const resequenced = withResequencedOrder(newList);
      await Promise.all(
        resequenced.map((inv) => supabase.from('invocations').update({ display_order: inv.sort_order }).eq('id', inv.id))
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-invocations-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocations-list'] });
    },
  });

  const deleteContentMutation = useMutation({
    mutationFn: async (contentId: string) => {
      const content = contents.find((c) => c.id === contentId);
      // Corbeille d'abord ; le fichier est gardé pour pouvoir le restaurer (règle « ne jamais rien perdre », 2026-10-19)
      if (!content || !user?.id) throw new Error('Contenu introuvable');
      await trashThenDelete({ userId: user.id, type: 'invocation_content', id: contentId, label: content.file_name || 'Contenu', data: content,
        remove: () => supabase.from('invocation_content').delete().eq('id', contentId) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-invocation-contents-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocation-contents-all'] });
      toast.success('Contenu supprimé');
      setDeleteContentId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  // Upload file (video/audio/pdf/image)
  const handleUploadContent = useCallback(async (invocationId: number, files: FileList) => {
    if (!user?.id) { toast.error('Non connecté'); return; }
    setIsUploading(true);
    setUploadingInvId(invocationId);
    try {
      const existingCount = contents.filter((c) => c.invocation_id === invocationId).length;
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.split('.').pop();
        const path = `invocation-${invocationId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from('invocation-content').upload(path, await compressDocument(file), { upsert: false });
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from('invocation-content').getPublicUrl(path);
        let content_type = 'document';
        if (file.type.startsWith('video/')) content_type = 'video';
        else if (file.type.startsWith('audio/')) content_type = 'audio';
        else if (file.type === 'application/pdf') content_type = 'pdf';
        else if (file.type.startsWith('image/')) content_type = 'image';
        const { error: insErr } = await supabase.from('invocation_content').insert({
          invocation_id: invocationId, content_type, file_url: urlData.publicUrl,
          file_name: file.name, display_order: existingCount + i, uploaded_by: user.id,
        });
        if (insErr) throw insErr;
      }
      queryClient.invalidateQueries({ queryKey: ['admin-invocation-contents-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocation-contents-all'] });
      toast.success(`${files.length} fichier(s) téléversé(s) ✅`);
      // Un seul message pour tout le lot de fichiers
      { const inv = invocations.find((x) => x.id === invocationId); void prevenirNouveauContenu({ carte: { chemin: '/invocations' }, quoi: `${inv?.title_french || 'Une invocation'} : ${files.length > 1 ? 'de nouveaux contenus' : 'un nouveau contenu'}`, url: `/invocations?item=${invocationId}` }); }
    } catch (e) {
      toast.error(errorMessage(e) || 'Erreur upload');
    } finally {
      setIsUploading(false);
      setUploadingInvId(null);
    }
  }, [user, contents, invocations, queryClient]);

  // Upload image for invocation card
  const handleUploadImage = useCallback(async (invocationId: number, file: File) => {
    setIsUploadingImage(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `invocation-icons/${invocationId}.${ext}`;
      const { error: upErr } = await supabase.storage.from('invocation-content').upload(path, await compressDocument(file), { upsert: true });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('invocation-content').getPublicUrl(path);
      const imageUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      const { error } = await supabase.from('invocations').update({ image_url: imageUrl }).eq('id', invocationId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['admin-invocations-full'] });
      queryClient.invalidateQueries({ queryKey: ['invocations-list'] });
      toast.success('Image mise à jour ✅');
    } catch (e) {
      toast.error(errorMessage(e));
    }
    setIsUploadingImage(false);
  }, [queryClient]);

  useEditDraftResume('dinislam_invocation', invocations, (inv) => openEdit(inv));

  const openAdd = (onglet?: string) => {
    setEditingInvocation(null);
    setFormTitle(''); setFormTitleAr(''); setFormContentAr(''); setFormContentFr(''); setFormCategory('quotidienne');
    setFormOnglet(onglet ?? '');
    setFormOpen(true);
  };

  // Arrivée par « + Ajouter une invocation dans … » : le formulaire s'ouvre une fois, sur le bon onglet
  const ouvertureFaite = useRef(false);
  useEffect(() => {
    if (demandeOuverture === null || ouvertureFaite.current) return;
    ouvertureFaite.current = true;
    openAdd(demandeOuverture);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeOuverture]);

  const openEdit = (inv) => {
    setEditingInvocation(inv);
    setFormTitle(inv.title_french || '');
    setFormTitleAr(inv.title_arabic || '');
    setFormContentAr(inv.content_arabic || '');
    setFormContentFr(inv.content_french || '');
    setFormCategory(inv.category || 'quotidienne');
    setFormOnglet(inv.onglet_id ?? '');
    setFormOpen(true);
  };

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="h-3.5 w-3.5" />;
      case 'audio': return <Volume2 className="h-3.5 w-3.5" />;
      case 'pdf': return <FileText className="h-3.5 w-3.5 text-red-500" />;
      case 'image': return <ImageIcon className="h-3.5 w-3.5 text-blue-500" />;
      default: return <File className="h-3.5 w-3.5" />;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="h-4 w-4 mr-2" /> Retour</Button>
        <Button onClick={() => openAdd()}><Plus className="h-4 w-4 mr-2" /> Ajouter une invocation <DraftDot draftKey="dinislam_invocation" className="ml-1.5" /></Button>
      </div>

      <div>
        <h2 className="text-xl font-bold text-foreground">Gestion des Invocations</h2>
        <p className="text-sm text-muted-foreground">Glissez-déposez pour réordonner. Cliquez sur 📷 pour changer l'image, sur 📁 pour ajouter du contenu.</p>
      </div>

      {/* ✅ Valider / ↩️ invalider des invocations pour un élève (comme les sourates et Nourania, 2026-11-18) */}
      <ValiderPourEleve genre="invocation" profiles={eleves}
        elements={invocations.map((i) => ({ id: String(i.id), libelle: i.title_french || i.title_arabic || `Invocation ${i.id}` }))} />

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
      ) : (
        <div className="space-y-2">
          <SortableCardList
            items={invocations}
            onReorder={(newOrder) => reorderMutation.mutate(newOrder)}
            renderItem={(inv, { ref, style, isDragging, ...dragAttrs }) => {
                const index = invocations.findIndex((i) => i.id === inv.id);
                const Icon = getDefaultIcon(inv.title_french);
                const invContents = contents.filter((c) => c.invocation_id === inv.id);
                const isThisUploading = isUploading && uploadingInvId === inv.id;

                return (
                  <div key={inv.id} ref={ref} style={style} {...dragAttrs} className={isDragging ? 'opacity-60' : ''}>
                    <Card>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-center gap-3">
                          {/* Icon / Image */}
                          <div className="relative shrink-0">
                            {inv.image_url ? (
                              <img src={inv.image_url} alt={inv.title_french} className="w-12 h-12 rounded-xl object-contain bg-muted" />
                            ) : (
                              <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-teal-400 to-teal-600">
                                <Icon className="h-6 w-6 text-white" />
                              </div>
                            )}
                            {/* Image upload overlay */}
                            <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/30 rounded-xl opacity-0 hover:opacity-100 transition-opacity" onPointerDown={(e) => e.stopPropagation()}>
                              <input type="file" accept="image/*" className="hidden"
                                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUploadImage(inv.id, f); e.target.value = ''; }}
                              />
                              <ImageIcon className="h-4 w-4 text-white" />
                            </label>
                          </div>

                          {/* Info */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs text-muted-foreground">#{index + 1}</span>
                              <p className="font-bold text-sm text-foreground">{inv.title_french}</p>
                              <Badge variant="outline" className="text-xs">
                                {onglets.find((o) => o.id === inv.onglet_id)?.titre ?? 'Quotidien'}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground font-arabic">{inv.title_arabic}</p>
                            <p className="text-xs text-muted-foreground">{invContents.length} contenu(s)</p>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-1 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
                            {/* Upload content button — input inside Button to avoid overflow on neighbors */}
                            <Button variant="outline" size="sm" disabled={isThisUploading} className="h-8 px-2 gap-1 relative overflow-hidden">
                              <input
                                type="file" multiple
                                accept="video/*,audio/*,application/pdf,image/*"
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                onChange={(e) => { if (e.target.files?.length) handleUploadContent(inv.id, e.target.files); e.target.value = ''; }}
                                disabled={isThisUploading}
                              />
                              {isThisUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                            </Button>
                            <Button variant="outline" size="sm" className="h-8 px-2 relative" onClick={() => openEdit(inv)}>
                              <Pencil className="h-3.5 w-3.5" />
                              <DraftDot draftKey={editDraftKey('dinislam_invocation', inv.id)} tiny className="absolute -top-1 -right-1 text-[10px]" />
                            </Button>
                            <Button variant="outline" size="sm" className="h-8 px-2 text-destructive hover:text-destructive" onClick={() => setDeleteInvId(inv.id)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* Content list */}
                        {invContents.length > 0 && (
                          <div className="ml-14 space-y-1" onPointerDown={(e) => e.stopPropagation()}>
                            {invContents.map((content) => (
                              <div key={content.id} className="flex items-center justify-between bg-muted/50 rounded-lg px-2 py-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {getContentIcon(content.content_type)}
                                  <span className="text-xs truncate">{content.file_name}</span>
                                  <Badge variant="secondary" className="text-[10px] shrink-0 px-1">{content.content_type}</Badge>
                                </div>
                                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive hover:text-destructive shrink-0"
                                  onClick={() => setDeleteContentId(content.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                );
            }}
          />
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent level="nested">
          <DialogHeader>
            <DialogTitle>{editingInvocation ? 'Modifier l\'invocation' : 'Ajouter une invocation'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {!editingInvocation && <DraftRestoredBanner draft={draft} onCleared={() => { setFormTitle(''); setFormTitleAr(''); setFormContentAr(''); setFormContentFr(''); setFormCategory('quotidienne'); }} />}
            {editingInvocation && <DraftRestoredBanner draft={editDraft} onCleared={() => openEdit(editingInvocation)} />}
            <div>
              <Label>Titre (Français) *</Label>
              <Input value={formTitle} onChange={e => setFormTitle(e.target.value)} placeholder="Ex: Matin, Soir, Voyage..." />
            </div>
            <div>
              <Label>Titre (Arabe)</Label>
              <Input value={formTitleAr} onChange={e => setFormTitleAr(e.target.value)} placeholder="أذكار الصباح" className="font-arabic text-right" dir="rtl" />
            </div>
            <div>
              <Label>Texte de l'invocation (Arabe)</Label>
              <Textarea value={formContentAr} onChange={e => setFormContentAr(e.target.value)} placeholder="..." className="font-arabic text-right" dir="rtl" rows={3} />
            </div>
            <div>
              <Label>Traduction (Français)</Label>
              <Textarea value={formContentFr} onChange={e => setFormContentFr(e.target.value)} placeholder="Traduction..." rows={2} />
            </div>
            <div>
              <Label>Onglet</Label>
              <Select value={formOnglet || onglets.find((o) => o.cle === CLE_ONGLET_DEFAUT)?.id || ''} onValueChange={setFormOnglet}>
                <SelectTrigger><SelectValue placeholder="Quotidien" /></SelectTrigger>
                <SelectContent>
                  {onglets.map((o) => <SelectItem key={o.id} value={o.id}>{o.titre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <Button variant="outline" onClick={() => setFormOpen(false)}>Annuler</Button>
              <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending}>
                {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Enregistrer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirm delete invocation */}
      <ConfirmDeleteDialog
        open={!!deleteInvId}
        onOpenChange={(open) => !open && setDeleteInvId(null)}
        onConfirm={() => { if (deleteInvId) deleteMutation.mutate(deleteInvId); }}
        description="Cette invocation et tout son contenu seront supprimés définitivement."
      />

      {/* Confirm delete content */}
      <ConfirmDeleteDialog
        open={!!deleteContentId}
        onOpenChange={(open) => !open && setDeleteContentId(null)}
        onConfirm={() => { if (deleteContentId) deleteContentMutation.mutate(deleteContentId); }}
        description="Il part dans la corbeille de Paramètres, d'où tu pourras le remettre."
      />
    </div>
  );
};

export default AdminInvocationManager;
