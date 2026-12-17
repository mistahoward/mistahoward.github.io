import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { route } from "preact-router";
import { ThemeToggle } from "./ThemeToggle";
import type { NavItem } from "../../../types/navbar.types";
import { updatePageTitle } from "../../../utils/title";
import { ResumeLink } from "../ResumeLink";
import { scrollToElementAndHold } from "../../../utils/ui";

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
	const menuToggleRef = useRef<HTMLButtonElement>(null);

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

	// While the full-screen menu is open the page behind it doesn't scroll. Escape closes it,
	// and so does widening the window to where the desktop links show.
	useLayoutEffect(() => {
		if (!mobileMenuOpen) return undefined;

		const close = () => setMobileMenuOpen(false);
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			close();
			menuToggleRef.current?.focus();
		};
		const desktop = window.matchMedia("(min-width: 576px)");
		const previousOverflow = document.body.style.overflow;

		document.body.style.overflow = "hidden";
		document.addEventListener("keydown", onKeyDown);
		desktop.addEventListener("change", close);
		return () => {
			document.body.style.overflow = previousOverflow;
			document.removeEventListener("keydown", onKeyDown);
			desktop.removeEventListener("change", close);
		};
	}, [mobileMenuOpen]);

	// Tabbing past the last link would land on the page hidden behind the menu, so close it.
	const onNavFocusOut = (event: FocusEvent) => {
		const next = event.relatedTarget as Node | null;
		if (mobileMenuOpen && next && !(event.currentTarget as HTMLElement).contains(next)) setMobileMenuOpen(false);
	};

	const handleNavClick = (item: NavItem) => {
		if (item.id === "name") {
			route("/");
			setMobileMenuOpen(false);
			window.scrollTo({ top: 0, behavior: "smooth" });
			return;
		}

		setMobileMenuOpen(false);

		// Already on this section's route, so no route change will scroll to it (see SectionScroller).
		if (window.location.pathname === `/${item.id}`) {
			const section = document.getElementById(item.id);
			if (section) scrollToElementAndHold(section);
			return;
		}

		route(`/${item.id}`);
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
		<nav className={`custom-navbar${mobileMenuOpen ? " is-menu-open" : ""}`} aria-label="Main" onFocusOut={onNavFocusOut}>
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
					<ResumeLink className="navbar-resume">
						Resume
					</ResumeLink>
				</div>

				<div className="navbar-mobile-controls d-sm-none">
					<ThemeToggle />
					<button
						ref={menuToggleRef}
						type="button"
						className="navbar-hamburger"
						aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
						aria-expanded={mobileMenuOpen}
						aria-controls={mobileMenuOpen ? "navbar-mobile-menu" : undefined}
						onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
					>
						<span className="navbar-toggler-icon" aria-hidden="true" />
					</button>
				</div>

				{mobileMenuOpen && (
					<div id="navbar-mobile-menu" className="navbar-mobile-menu">
						<div className="navbar-mobile-links">{renderNavLinks("navbar-link")}</div>
						<div className="navbar-mobile-actions">
							<a className="navbar-mobile-action navbar-mobile-action--primary" href="mailto:me@jayhoward.dev">
								Email me
							</a>
							<ResumeLink className="navbar-mobile-action">
								Resume
							</ResumeLink>
						</div>
					</div>
				)}
			</div>
		</nav>
	);
};