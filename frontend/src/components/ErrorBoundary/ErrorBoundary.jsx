import { Component } from "react";
import PropTypes from "prop-types";
import "./ErrorBoundary.scss";

// გვერდის კოდში მომხდარ შეცდომას იჭერს. ამის გარეშე React მთელ აპს
// შლის და მომხმარებელი ცარიელ თეთრ ეკრანს ხედავს.
// React ამას მხოლოდ class კომპონენტით უშვებს.
class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(prevProps) {
    // სხვა გვერდზე გადასვლისას შეტყობინება ქრება.
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="error-boundary" role="alert">
        <h1>რაღაც შეფერხდა</h1>
        <p>გვერდი ვერ გაიხსნა. სცადე მისი განახლება.</p>
        <button
          type="button"
          className="error-boundary__reload"
          onClick={() => window.location.reload()}
        >
          გვერდის განახლება
        </button>
        {/* Link-ის ნაცვლად ჩვეულებრივი ბმული: აპი თავიდან იტვირთება და Router-ის გარეთაც მუშაობს. */}
        <a href="/" className="error-boundary__home">
          მთავარ გვერდზე დაბრუნება
        </a>
      </div>
    );
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node,
  resetKey: PropTypes.string,
};

export default ErrorBoundary;
