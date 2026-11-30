import { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import { FaApple } from "react-icons/fa";

import {
    FiSmartphone,
    FiEye,
    FiEyeOff,
    FiX,
    FiArrowLeft
} from "react-icons/fi";

import "./Auth.css";

function Register() {
    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);

    function unavailable(feature) {
        setMessage(`${feature} is not available yet`);
    }

    function handleContinue(e) {
        e.preventDefault();
        setMessage("");
        setStep(2);
    }

    function handleRegister(e) {
        e.preventDefault();

        if (!username.trim() || password.length < 6) {
            setMessage("Please enter valid information");
            return;
        }

        const newUser = {
            _id: "demo-new-user",
            username: username.trim(),
            email: email.trim(),
            bio: ""
        };

        sessionStorage.setItem(
            "demoUser",
            JSON.stringify(newUser)
        );

        sessionStorage.setItem("token", "demo-token");

        window.location.href = "/profile";
    }

    return (
        <div className="auth-overlay">

            <div className="auth-container">

                <button
                    type="button"
                    className="auth-close"
                    aria-label="Close"
                    onClick={() => window.location.href = "/"}
                >
                    <FiX />
                </button>

                {step === 1 ? (
                    <>
                        <h2>Sign Up</h2>

                        <p className="auth-description">
                            Create an account to join communities
                            and be part of the conversation.
                        </p>

                        <div className="social-buttons">

                            <button
                                type="button"
                                className="social-button"
                                onClick={() => unavailable("Phone signup")}
                            >
                                <span className="social-icon">
                                    <FiSmartphone size={20} />
                                </span>

                                Continue with phone number
                            </button>

                            <button
                                type="button"
                                className="social-button"
                                onClick={() => unavailable("Google signup")}
                            >
                                <span className="social-icon">
                                    <FcGoogle size={22} />
                                </span>

                                Continue with Google
                            </button>

                            <button
                                type="button"
                                className="social-button"
                                onClick={() => unavailable("Apple signup")}
                            >
                                <span className="social-icon">
                                    <FaApple size={22} />
                                </span>

                                Continue with Apple
                            </button>

                        </div>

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
                                disabled={!email.trim()}
                            >
                                Continue
                            </button>

                        </form>
                    </>
                ) : (
                    <>
                        <button
                            type="button"
                            className="auth-back"
                            aria-label="Go back"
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

                            <div className="password-field">

                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    placeholder="Password *"
                                    aria-label="Password"
                                    value={password}
                                    onChange={(e) =>
                                        setPassword(e.target.value)
                                    }
                                    minLength={6}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    {showPassword ? (
                                        <FiEyeOff size={20} />
                                    ) : (
                                        <FiEye size={20} />
                                    )}
                                </button>

                            </div>

                            <p className="auth-message">
                                {message}
                            </p>

                            <button
                                type="submit"
                                className="auth-submit"
                                disabled={
                                    !username.trim() ||
                                    password.length < 6
                                }
                            >
                                Sign Up
                            </button>

                        </form>
                    </>
                )}

            </div>

        </div>
    );
}

export default Register;