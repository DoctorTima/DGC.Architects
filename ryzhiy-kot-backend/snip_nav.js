  menu = rkMenu();
  toggleMenu = () => this.menu.toggle();
  closeMenu = () => this.menu.close();
  navMount() {
    this._navKey = (e) => { if (e.key === 'Escape') this.menu.close(true); };
    this._navResize = () => { if (window.innerWidth >= 1000) this.menu.close(); };
    document.addEventListener('keydown', this._navKey);
    window.addEventListener('resize', this._navResize);
  }
  navUnmount() {
    this.menu.close();
    document.removeEventListener('keydown', this._navKey);
    window.removeEventListener('resize', this._navResize);
  }
  navVals() { return { toggleMenu: this.toggleMenu, closeMenu: this.closeMenu }; }
