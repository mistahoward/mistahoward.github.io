import { useEffect, useState } from "preact/hooks";
import { route } from "preact-router";
import { ThemeToggle } from "./ThemeToggle";
import type { NavItem } from "../../../types/navbar.types";
import { updatePageTitle } from "../../../utils/title";

const navItems: NavItem[] = [
	{ id: "about", label: "About" },
	{ id: "projects", label: "Projects" },
	{ id: "pet-dex", label: "Pet Dex" },
	{ id: "blogs", label: "Blog" },
];
const brandItem: NavItem = { id: "name", label: "J.H" };

export const Navbar = () => {
	const [activeSection, setActiveSection] = useState<string>("");
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [currentPath, setCurrentPath] = useState<string>("");

	useEffect(() => {
		setCurrentPath(window.location.pathname);

		const handleRouteChange = () => setCurrentPath(window.location.pathname);

		window.addEventListener("popstate", handleRouteChange);

		const interval = setInterval(() => {
			if (window.location.pathname !== currentPath) setCurrentPath(window.location.pathname);
		}, 100);

		return () => {
			window.removeEventListener("popstate", handleRouteChange);
			clearInterval(interval);
		};
	}, [currentPath]);

	useEffect(() => {
		const homePageRoutes = ["/", "/about", "/projects", "/pet-dex", "/blogs"];
		const isHomePageRoute = homePageRoutes.includes(currentPath);
		const isBlogPostRoute = currentPath.startsWith("/blog/");

		if (isHomePageRoute) {
			const sectionIds = navItems.map(item => item.id);
			const handleScroll = () => {
				const navbar = document.querySelector<HTMLElement>(".custom-navbar");
				const navbarHeight = navbar ? navbar.offsetHeight : 0;
				const offset = navbarHeight + 20;
				const active = sectionIds.find(id => {
					const section = document.getElementById(id);
					if (!section) return false;
					const rect = section.getBoundingClientRect();
					return rect.top <= offset && rect.bottom > offset;
				});
				setActiveSection(active || "");
				// Update page title based on active section
				updatePageTitle(active || "");
			};
			document.addEventListener("scroll", handleScroll, { passive: true });
			handleScroll();
			return () => document.removeEventListener("scroll", handleScroll);
		} else if (isBlogPostRoute) {
			// For blog post routes, don't apply scroll detection - let the blog post component handle the title
			setActiveSection("blogs");
		} else {
			switch (true) {
				case currentPath === "/about":
					setActiveSection("about");
					break;
				case currentPath === "/projects":
					setActiveSection("projects");
					break;
				case currentPath === "/pet-dex":
					setActiveSection("pet-dex");
					break;
				case currentPath === "/blogs":
				case currentPath.startsWith("/blog/"):
					setActiveSection("blogs");
					break;
				default:
					setActiveSection("");
					break;
			}
		}
	}, [currentPath]);

	const handleNavClick = (item: NavItem) => {
		if (item.id === "name") {
			route("/");
			setMobileMenuOpen(false);
			window.scrollTo({ top: 0, behavior: "smooth" });
			return;
		}

		route(`/${item.id}`);
		setMobileMenuOpen(false);
	};

	const renderNavLinks = (className: string) =>
		navItems.map(item => (
			<button
				key={item.id}
				className={`${className}${activeSection === item.id ? " active" : ""}`}
				aria-current={activeSection === item.id ? "page" : undefined}
				onClick={() => handleNavClick(item)}
			>
				{item.label}
			</button>
		));

	return (
		<nav className="custom-navbar" aria-label="Main">
			<div className="custom-navbar-inner">
				<button className="navbar-brand-mark" onClick={() => handleNavClick(brandItem)}>
					{brandItem.label}
				</button>

				<div className="navbar-links d-none d-sm-flex">
					{renderNavLinks("navbar-link")}
				</div>

				<div className="navbar-spacer d-none d-sm-flex" aria-hidden="true" />

				<div className="navbar-actions d-none d-sm-flex">
					<ThemeToggle />
					<a className="navbar-resume" href="/resume.pdf" download="Jay-Howard-Resume.pdf">
						Resume
					</a>
				</div>

				<div className="navbar-mobile-controls d-sm-none">
					<ThemeToggle />
					<button
						className="navbar-hamburger"
						aria-label="Open menu"
						onClick={() => setMobileMenuOpen(true)}
						style={{ display: mobileMenuOpen ? "none" : undefined }}
					>
						<span className="navbar-toggler-icon" />
					</button>
				</div>

				{mobileMenuOpen && (
					<div className="navbar-mobile-overlay" onClick={() => setMobileMenuOpen(false)}>
						<div className="navbar-mobile-menu" onClick={e => e.stopPropagation()}>
							<button className="navbar-mobile-close" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}>
								&times;
							</button>
							<div className="navbar-mobile-links">
								{renderNavLinks("navbar-link")}
							</div>
						</div>
					</div>
				)}
			</div>
		</nav>
	);
};