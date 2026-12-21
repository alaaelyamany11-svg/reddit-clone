import { useState } from "react";
import SocialButtons from "../components/SocialButtons";
import PasswordField from "../components/PasswordField";
import AuthModal from "../components/AuthModal";
import { API_URL } from "../../apiConfig";
import "./Auth.css";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    function unavailable(feature) {
        setMessage(`${feature} is not available yet`);
    }

    async function handleLogin(e) {
        e.preventDefault();

        if (loading) return;

        setMessage("");
        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/auth/login`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        email: email.trim(),
                        password
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message);
                return;
            }

            sessionStorage.removeItem("demoUser");
            sessionStorage.setItem("token", data.token);

            window.location.href = "/profile";

        } catch {
            setMessage("Unable to connect to the server");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthModal>

            <h2>Log In</h2>

            <p className="auth-description">
                Welcome back! Log in to join communities
                and be part of the conversation.
            </p>

            <SocialButtons
                mode="login"
                setMessage={setMessage}
                setLoading={setLoading}
                loading={loading}
            />

            <div className="auth-divider">
                OR
            </div>

            <form onSubmit={handleLogin}>

                <input
                    type="text"
                    placeholder="Email or username *"
                    aria-label="Email or username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />

                <PasswordField
                    password={password}
                    setPassword={setPassword}
                />

                <div className="auth-footer">

                    <span
                        className="auth-link"
                        onClick={() => unavailable("Password reset")}
                    >
                        Forgot password?
                    </span>

                    <p>
                        New to Reddit?{" "}
                        <a href="/register">Sign Up</a>
                    </p>

                </div>

                <p className="auth-message">
                    {message}
                </p>

                <button
                    type="submit"
                    className="auth-submit"
                    disabled={!email.trim() || !password || loading}
                >
                    {loading ? "Logging in..." : "Log In"}
                </button>

            </form>

        </AuthModal>
    );
}

export default Login;