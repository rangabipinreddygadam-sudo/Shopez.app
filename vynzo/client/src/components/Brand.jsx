import { Link } from 'react-router-dom';
import logo from '../assets/vynzo-logo.svg';
import darkLogo from '../assets/vynzo-logo-dark.svg';

function Brand({ compact = false }) {
  const logoClass = compact ? 'brand__logo brand__logo--compact' : 'brand__logo';

  return (
    <Link className="brand" to="/" aria-label="VYNZO home">
      <img src={logo} alt="VYNZO" className={`${logoClass} brand__logo--light`} />
      <img src={darkLogo} alt="" aria-hidden="true" className={`${logoClass} brand__logo--dark`} />
    </Link>
  );
}

export default Brand;
