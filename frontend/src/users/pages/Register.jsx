import { useState } from "react";
import SocialButtons from "../components/SocialButtons";
import PasswordField from "../components/PasswordField";
import AuthModal from "../components/AuthModal";
import { FiArrowLeft } from "react-icons/fi";
import { API_URL } from "../../apiConfig";
import "./Auth.css";

function Register() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    function handleContinue(e) {
        e.preventDefault();

        if (loading) return;

        setMessage("");
        setStep(2);
    }

    async function handleRegister(e) {
        e.preventDefault();

        if (loading) return;

        setMessage("");

        if (!username.trim() || password.length < 6) {
            setMessage("Please enter valid information");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/auth/register`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        username: username.trim(),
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
            sessionStorage.removeItem("token");

            window.location.href = "/login";

        } catch {
            setMessage("Unable to connect to the server");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthModal>

            {step === 1 ? (
                <>
                    <h2>Sign Up</h2>

                    <p className="auth-description">
                        Create an account to join communities
                        and be part of the conversation.
                    </p>

                    <SocialButtons
                        mode="signup"
                        setMessage={setMessage}
                        setLoading={setLoading}
                        loading={loading}
                    />

                    <div className="auth-divider">
                        OR
                    </div>

                    <form onSubmit={handleContinue}>

                        <input
                            type="email"
                            placeholder="Email *"
                            aria-label="Email"
                            value={email}
                            onChange={(e) =>
                                setEmail(e.target.value)
                            }
                            required
                        />

                        <div className="auth-footer">
                            Already a redditor?{" "}
                            <a href="/login">Log In</a>
                        </div>

                        <p className="auth-message">
                            {message}
                        </p>

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={!email.trim() || loading}
                        >
                            {loading ? "Please wait..." : "Continue"}
                        </button>

                    </form>
                </>
            ) : (
                <>
                    <button
                        type="button"
                        className="auth-back"
                        aria-label="Go back"
                        disabled={loading}
                        onClick={() => {
                            setStep(1);
                            setMessage("");
                        }}
                    >
                        <FiArrowLeft />
                    </button>

                    <h2>Create your account</h2>

                    <p className="auth-description">
                        Choose your username and password.
                    </p>

                    <form onSubmit={handleRegister}>

                        <input
                            type="text"
                            placeholder="Username *"
                            aria-label="Username"
                            value={username}
                            onChange={(e) =>
                                setUsername(e.target.value)
                            }
                            required
                        />

                        <PasswordField
                            password={password}
                            setPassword={setPassword}
                            minLength={6}
                        />

                        <p className="auth-message">
                            {message}
                        </p>

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={
                                !username.trim() ||
                                password.length < 6 ||
                                loading
                            }
                        >
                            {loading ? "Creating account..." : "Sign Up"}
                        </button>

                    </form>
                </>
            )}

        </AuthModal>
    );
}

export default Register;