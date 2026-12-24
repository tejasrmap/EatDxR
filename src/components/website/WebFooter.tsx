import { Link } from "react-router-dom";
import { Smartphone, ArrowUpRight } from "lucide-react";

const groups = [
  { title: "Explore", links: [
    ["/dishes", "Dishes"], ["/restaurants", "Restaurants"], ["/map", "Food map"], ["/critics", "Critics"]
  ] },
  { title: "Your food world", links: [
    ["/lists", "Food guides"], ["/journal", "Food journal"], ["/cravings", "Cravings"], ["/wrapped", "Year in food"]
  ] },
  { title: "Madeater", links: [
    ["/privacy", "Privacy policy"], ["/delete-account", "Delete account"], ["/admin/seed", "Admin tools"]
  ] }
];

export function WebFooter() {
  return (
    <footer className="me-web-footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="me-footer-app flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2>Take your food discoveries with you.</h2>
            <p>Explore, log and share meals in the app experience.</p>
          </div>
          <Link to="/app" className="me-primary inline-flex items-center gap-2 self-start sm:self-center px-5 py-3 rounded-xl font-semibold text-sm">
            <Smartphone size={18} aria-hidden="true" /> Open app view <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-10 py-9">
          <div className="col-span-2 lg:col-span-1">
            <Link to="/" className="inline-flex items-baseline" aria-label="Madeater home"><span className="me-brand-name">madeater</span><span className="me-brand-dot">.</span></Link>
            <p className="me-muted text-sm mt-3 max-w-xs">A place for food lovers to discover, review and remember great meals.</p>
          </div>
          {groups.map(group => (
            <nav key={group.title} aria-label={group.title}>
              <h3 className="font-semibold text-sm mb-3">{group.title}</h3>
              <ul className="space-y-2">
                {group.links.map(([path, label]) => <li key={path}><Link className="me-muted text-sm hover:underline inline-flex min-h-8 items-center" to={path}>{label}</Link></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="me-footer-bottom text-sm me-muted">© {new Date().getFullYear()} Madeater Global</div>
      </div>
    </footer>
  );
}
