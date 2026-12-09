import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { catalogApi } from '../../lib/api'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { Plus, Edit3, Trash2, Loader2, CheckCircle, X } from 'lucide-react'
import toast from 'react-hot-toast'

interface Category {
  id: string; name: string; description?: string
  iconUrl?: string; active: boolean; order?: number
}

export default function AdminCategoriesPage() {
  const qc = useQueryClient()
  const [editItem, setEditItem] = useState<Category | null>(null)
  const [newName, setNewName]   = useState('')
  const [newDesc, setNewDesc]   = useState('')
  const [showNew, setShowNew]   = useState(false)

  const { data: categories = [], isLoading } = useQuery<Category[]>({
    queryKey: ['admin-categories'],
    queryFn: () => catalogApi.get('/catalog/admin?lang=en').then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: { name: string; description: string }) => catalogApi.post('/catalog', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      toast.success('Category created')
      setNewName(''); setNewDesc(''); setShowNew(false)
    },
    onError: () => toast.error('Failed to create category'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Category> }) =>
      catalogApi.patch(`/catalog/${id}`, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      toast.success('Category updated')
      setEditItem(null)
    },
    onError: () => toast.error('Failed to update category'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => catalogApi.delete(`/catalog/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] })
      toast.success('Category deactivated')
    },
    onError: () => toast.error('Failed to deactivate category'),
  })

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title="Service Categories" subtitle="Manage the services offered on the platform" />
        <div className="dashboard-content">

          <div className="flex justify-end">
            <button onClick={() => setShowNew(true)}
              className="btn-primary flex items-center gap-2">
              <Plus className="w-4 h-4" /> New Category
            </button>
          </div>

          {/* New category form */}
          {showNew && (
            <div className="card border-primary-200 bg-primary-50 space-y-3">
              <div className="flex items-center justify-between">
                <p className="font-bold text-primary-800 text-sm">New Category</p>
                <button onClick={() => setShowNew(false)}><X className="w-4 h-4 text-gray-400" /></button>
              </div>
              <input className="input text-sm" placeholder="Category name (e.g. Plumbing)" value={newName} onChange={e => setNewName(e.target.value)} />
              <input className="input text-sm" placeholder="Description (optional)" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
              <button onClick={() => createMutation.mutate({ name: newName.trim(), description: newDesc.trim() })}
                disabled={!newName.trim() || createMutation.isPending}
                className="btn-primary text-sm flex items-center gap-2 disabled:opacity-50">
                {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                Create
              </button>
            </div>
          )}

          {/* Category list */}
          <div className="card overflow-hidden p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[1,2,3,4,5].map(i => <div key={i} className="h-12 bg-gray-50 rounded-xl animate-pulse" />)}</div>
            ) : (
              <div className="divide-y divide-gray-50">
                {categories.map(cat => (
                  <div key={cat.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50">
                    <div className={`w-2 h-8 rounded-full flex-shrink-0 ${cat.active ? 'bg-green-400' : 'bg-gray-300'}`} />
                    <div className="flex-1 min-w-0">
                      {editItem?.id === cat.id ? (
                        <div className="flex gap-2 items-center">
                          <input className="input text-sm flex-1 py-1.5" value={editItem.name}
                            onChange={e => setEditItem({ ...editItem, name: e.target.value })} />
                          <button onClick={() => updateMutation.mutate({ id: cat.id, data: { name: editItem.name } })}
                            disabled={updateMutation.isPending}
                            className="text-xs bg-primary-600 text-white px-3 py-1.5 rounded-lg font-semibold">Save</button>
                          <button onClick={() => setEditItem(null)} className="text-xs text-gray-500 px-2 py-1.5">Cancel</button>
                        </div>
                      ) : (
                        <>
                          <p className="font-semibold text-gray-900 text-sm">{cat.name}</p>
                          {cat.description && <p className="text-xs text-gray-400 mt-0.5">{cat.description}</p>}
                        </>
                      )}
                    </div>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${cat.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {cat.active ? 'Active' : 'Inactive'}
                    </span>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button onClick={() => setEditItem(cat)}
                        className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => { if (confirm(`Deactivate "${cat.name}"?`)) deleteMutation.mutate(cat.id) }}
                        disabled={deleteMutation.isPending}
                        className="p-1.5 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {categories.length === 0 && (
                  <div className="text-center py-12 text-gray-400">No categories yet. Create one above.</div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
