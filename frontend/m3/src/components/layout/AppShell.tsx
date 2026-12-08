import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

export function AppShell(){
  return <div className="app-shell">
    <Sidebar/>
    <div className="main-column">
      <Header/>
      <main className="main-content"><Outlet/></main>
      <footer className="page-footer"><span className="footer-brand">OLIVECONNECT <i>·</i> COOPÉRATIVE OLÉICOLE DE SFAX</span><span>© 2026</span></footer>
    </div>
  </div>;
}
