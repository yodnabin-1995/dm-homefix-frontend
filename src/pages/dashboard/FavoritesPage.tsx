import { useT } from '../../hooks/useTranslation'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import DashboardSidebar from '../../components/DashboardSidebar'
import DashboardTopbar from '../../components/DashboardTopbar'
import { Link } from 'react-router-dom'
import { Heart, MapPin, Star, CheckCircle } from 'lucide-react'
import { accountApi } from '../../lib/api'
import toast from 'react-hot-toast'

const STORAGE_KEY = 'dm_favorites'

interface Technician {
  id: string; firstName: string; lastName: string;
  specialization?: string; rating?: number; totalJobs?: number;
  rate?: number; status: string; avatarUrl?: string; serviceLocation?: string;
}

function getStoredFavs(): string[] {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') } catch { return [] }
}
function storeFavs(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
}

export default function FavoritesPage() {
  const { t } = useT()
  const [favIds, setFavIds] = useState<string[]>(getStoredFavs)

  const { data: techs = [], isLoading } = useQuery<Technician[]>({
    queryKey: ['technicians-for-favorites'],
    queryFn: () => accountApi.get('/admin/users?role=TECHNICIAN').then(r => r.data),
  })

  const favorites = techs.filter(tech => favIds.includes(tech.id))

  function removeFavorite(id: string) {
    const updated = favIds.filter(f => f !== id)
    setFavIds(updated)
    storeFavs(updated)
    toast.success(t('favorites.removeHint'))
  }

  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <main className="dashboard-main">
        <DashboardTopbar title={t('favorites.title')} subtitle={t('favorites.subtitle')} />
        <div className="dashboard-content">

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="card h-48 animate-pulse bg-gray-100" />
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-24">
            <Heart className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">{t('favorites.noFavs')}</h3>
            <p className="text-gray-500 text-sm mb-6">{t('favorites.noFavsDesc')}</p>
            <Link to="/technicians" className="bg-primary-600 text-white font-semibold px-6 py-3 rounded-full text-sm">
              {t('favorites.findTechs')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {favorites.map(tech => (
              <div key={tech.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4 mb-4">
                  <div className="relative flex-shrink-0">
                    {tech.avatarUrl ? (
                      <img src={tech.avatarUrl} className="w-14 h-14 rounded-2xl object-cover" alt="" />
                    ) : (
                      <div className="w-14 h-14 bg-gradient-to-br from-primary-400 to-primary-700 rounded-2xl flex items-center justify-center text-white text-lg font-bold">
                        {tech.firstName[0]}{tech.lastName[0]}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-bold text-gray-900 truncate">{tech.firstName} {tech.lastName}</h3>
                      <CheckCircle className="w-4 h-4 text-primary-600 flex-shrink-0" />
                    </div>
                    <p className="text-sm text-gray-500 truncate">{tech.specialization ?? t('favorites.generalTech')}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                      <span className="text-sm font-bold text-gray-800">{tech.rating ?? '-'}</span>
                      {tech.totalJobs != null && (
                        <span className="text-xs text-gray-400">({tech.totalJobs} {t('favorites.jobs')})</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => removeFavorite(tech.id)}
                    className="p-1.5 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0 group">
                    <Heart className="w-5 h-5 text-red-400 fill-red-400 group-hover:text-red-600" />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500 mb-4 pb-4 border-b border-gray-100">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />{tech.serviceLocation ?? 'Debre Markos'}
                  </span>
                  {tech.rate && <span className="font-semibold text-primary-600">ETB {tech.rate}/hr</span>}
                </div>

                <div className="flex gap-2">
                  <Link
                    to={`/technicians/${tech.id}`}
                    className="flex-1 text-center text-sm font-semibold text-primary-600 border border-primary-200 py-2 rounded-xl hover:bg-primary-50 transition-colors">
                    {t('favorites.viewProfile')}
                  </Link>
                  <Link
                    to={`/book?technicianId=${tech.id}`}
                    className="flex-1 text-center text-sm font-semibold bg-primary-600 hover:bg-primary-700 text-white py-2 rounded-xl transition-colors">
                    {t('favorites.bookNow')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {favorites.length > 0 && (
          <p className="text-xs text-gray-400 mt-6 text-center">
            {t('favorites.removeHint')}{' '}
            <Link to="/technicians" className="text-primary-600 hover:underline">
              {t('favorites.browseMore')}
            </Link>
          </p>
        )}
        </div>
      </main>
    </div>
  )
}
