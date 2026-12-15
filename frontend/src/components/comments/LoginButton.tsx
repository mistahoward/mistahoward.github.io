import { LuGithub } from "react-icons/lu";
import { useAuth } from "../../contexts/AuthContext";

export const LoginButton = () => {
	const { signIn } = useAuth();

	const handleLogin = async () => {
		try {
			await signIn();
		} catch (error) {
			console.error("Login failed:", error);
		}
	};

	return (
		<button type="button" onClick={handleLogin} className="post-pill">
			<LuGithub aria-hidden="true" />
			Sign in with GitHub
		</button>
	);
};
