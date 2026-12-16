import { ComponentChildren } from "preact";
import { useState } from "preact/hooks";

interface ProjectImageProps {
	src: string;
	alt: string;
	className: string;
	loading?: "lazy" | "eager";
	// Shown in its place when the image can't be loaded.
	fallback?: ComponentChildren;
}

// Until a deploy finishes, the site answers a new image's address with the home page, and the
// browser keeps that for hours. So a failed image is asked for once more at an address nothing has
// cached. If that fails too, the fallback shows, never a broken icon.
export const ProjectImage = ({ src, alt, className, loading, fallback = null }: ProjectImageProps) => {
	const [retrySrc, setRetrySrc] = useState<string | null>(null);
	const [failed, setFailed] = useState(false);

	if (failed) return <>{fallback}</>;

	const handleError = () => {
		if (retrySrc) {
			setFailed(true);
			return;
		}
		setRetrySrc(`${src}${src.includes("?") ? "&" : "?"}retry=${Date.now()}`);
	};

	return <img src={retrySrc ?? src} alt={alt} loading={loading} className={className} onError={handleError} />;
};
