import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="w-full py-6 px-10 bg-white shadow-sm flex justify-between items-center">
        <h1 className="text-2xl font-bold text-blue-600">Genenzis Academy</h1>
        <nav className="space-x-6">
          <Link href="/formations" className="text-gray-600 hover:text-blue-600">Formations</Link>
          <Link href="/enseignants" className="text-gray-600 hover:text-blue-600">Enseignants</Link>
          <Link href="/login" className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50">Connexion</Link>
          <Link href="/register" className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">Inscription</Link>
        </nav>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-4">
        <h2 className="text-5xl font-extrabold text-gray-900 mb-6 tracking-tight">
          L'excellence éducative propulsée par l'IA
        </h2>
        <p className="text-xl text-gray-600 mb-10 max-w-2xl">
          Trouvez les meilleurs enseignants, suivez des cours sur mesure et atteignez vos objectifs grâce à notre plateforme de mise en relation de nouvelle génération.
        </p>

        <div className="w-full max-w-3xl flex p-2 bg-white rounded-full shadow-lg border border-gray-200">
          <input
            type="text"
            placeholder="Que souhaitez-vous apprendre ? (ex: Mathématiques, Piano, Anglais...)"
            className="flex-1 px-6 py-3 rounded-l-full outline-none text-gray-700"
          />
          <button className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 transition-colors">
            Rechercher
          </button>
        </div>
      </main>

      <footer className="w-full py-8 text-center text-gray-500 text-sm border-t border-gray-200 bg-white">
        &copy; {new Date().getFullYear()} Genenzis Academy. Tous droits réservés.
      </footer>
    </div>
  );
}