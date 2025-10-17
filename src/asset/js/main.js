
  document.addEventListener("DOMContentLoaded", function () {
        AOS.init ({
            once: false, 
            mirror: true, 
            offset: 200 
             });
         });

    //untuk edit dan delet bagian project 
     async function deleteProject(id) {
    if (confirm("Yakin ingin menghapus project ini?")) {
      const res = await fetch(`/projects/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        alert("Project berhasil dihapus");
        location.reload();
      } else {
        alert("Gagal menghapus project");
      }
    }
  }

  function editProject(id) {
    // Arahkan ke halaman edit
    window.location.href = `/projects/${id}/edit`;
  }