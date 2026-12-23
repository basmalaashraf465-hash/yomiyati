/* local store: everything lives in localStorage on this device */
(function(){
  var KEY = 'bosy_day_v1';
  window.Store = {
    mode: 'local',
    email: '',
    ready: Promise.resolve(),
    load: function(){
      try{
        var raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      }catch(e){ return null; }
    },
    queueSave: function(){},
    signOut: function(){}
  };
})();
