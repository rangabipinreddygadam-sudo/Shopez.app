import Brand from './Brand';

function Footer() {
  const groups = [
    { title: 'VYNZO', links: ['About us', 'Careers', 'Press', 'Stories'] },
    { title: 'Customer care', links: ['Help centre', 'Returns', 'Track order', 'Contact us'] },
    { title: 'Policies', links: ['Terms of use', 'Privacy', 'Payments', 'Shipping'] },
  ];

  return (
    <footer className="store-footer" id="seller">
      <div className="container store-footer__grid">
        <div className="footer-brand">
          <Brand />
          <p>Everything You Need. One Smart Destination.</p>
          <div className="social-links">
            <a href="#instagram" aria-label="Instagram">IG</a>
            <a href="#facebook" aria-label="Facebook">FB</a>
            <a href="#twitter" aria-label="Twitter">X</a>
          </div>
        </div>
        {groups.map((group) => (
          <div key={group.title}>
            <h3>{group.title}</h3>
            {group.links.map((link) => <a href={`#${link}`} key={link}>{link}</a>)}
          </div>
        ))}
        <div>
          <h3>Sell on VYNZO</h3>
          <p>Grow your business with millions of customers.</p>
          <button type="button">Register now</button>
        </div>
      </div>
      <div className="store-footer__bottom">
        <div className="container">
          <span>© 2026 VYNZO. All rights reserved.</span>
          <span>Made for India</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
